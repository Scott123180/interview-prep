import { type ChildProcess, spawn } from 'node:child_process';
import { request as httpRequest } from 'node:http';
import { createInterface } from 'node:readline';
import type { SttDevice, SttModel } from '@interview-prep/shared';
import { crashed, SttFailure, timedOut } from './failures.ts';

/** The running sidecar process (contracts/sidecar.md): the seam every provider test replaces. */
export interface SidecarHandle {
  readonly port: number;
  request(path: string, init?: { method?: 'GET' | 'POST'; body?: Uint8Array; timeoutMs?: number }): Promise<{ status: number; json: unknown }>;
  /** Resolves when the process ends; `detail` is the tail of its error output. */
  readonly exited: Promise<{ code: number | null; detail: string }>;
  kill(): void;
}

export interface SidecarLauncher {
  /** Start the sidecar and wait for its handshake. Throws SttFailure (not_installed, crashed, timeout). */
  launch(options: { model: SttModel; device: SttDevice }): Promise<SidecarHandle>;
}

export interface LaunchCommand {
  argv: string[];
  cwd: string;
  env: Record<string, string | undefined>;
}

const HANDSHAKE_MS = 30_000;
const REQUEST_MS = 10_000;
const STDERR_TAIL = 2000;
const NOT_INSTALLED_EXIT = 3;

type Handshake = { port: number } | { failure: SttFailure };

/** The port from the first JSON event line, or the failure the sidecar announced. */
function readHandshake(child: ChildProcess): Promise<Handshake | undefined> {
  return new Promise((resolve) => {
    const lines = createInterface({ input: child.stdout! });
    lines.on('line', (line) => {
      try {
        const event = JSON.parse(line) as { event?: string; port?: number; kind?: string; message?: string };
        if (event.event === 'listening' && typeof event.port === 'number') resolve({ port: event.port });
        if (event.event === 'error' && event.kind === 'not_installed') resolve({ failure: new SttFailure('not_installed', event.message ?? 'Not installed.') });
      } catch {
        // not an event line
      }
    });
    lines.on('close', () => resolve(undefined));
  });
}

function exitOf(child: ChildProcess, stderr: () => string): Promise<{ code: number | null; detail: string; notFound: boolean }> {
  return new Promise((resolve) => {
    child.once('error', (error: NodeJS.ErrnoException) => resolve({ code: null, detail: error.message, notFound: error.code === 'ENOENT' }));
    child.once('close', (code) => resolve({ code, detail: stderr(), notFound: false }));
  });
}

function startFailure(exit: { code: number | null; detail: string; notFound: boolean }): SttFailure {
  if (exit.notFound || exit.code === NOT_INSTALLED_EXIT) return new SttFailure('not_installed', 'Not installed.', exit.detail);
  return crashed(exit.detail);
}

/**
 * One HTTP exchange with the sidecar. node:http rather than fetch: fetch (undici) gives up waiting
 * for response headers after 300 s, shorter than the time a long recording may take on the CPU.
 */
function exchange(port: number, path: string, init: NonNullable<Parameters<SidecarHandle['request']>[1]>, signal: AbortSignal): Promise<{ status: number; json: unknown }> {
  return new Promise((resolve, reject) => {
    const method = init.method ?? 'GET';
    const body = init.body ? Buffer.from(init.body) : undefined;
    const headers = method === 'POST' ? { 'content-type': 'application/octet-stream', 'content-length': String(body?.length ?? 0) } : {};
    const req = httpRequest({ host: '127.0.0.1', port, path, method, headers, signal }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('error', reject);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode ?? 0, json: JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown });
        } catch (error) {
          reject(error as Error);
        }
      });
    });
    req.on('error', reject);
    req.end(body);
  });
}

async function request(port: number, exited: Promise<unknown>, path: string, init: Parameters<SidecarHandle['request']>[1] = {}) {
  const signal = AbortSignal.timeout(init.timeoutMs ?? REQUEST_MS);
  try {
    return await exchange(port, path, init, signal);
  } catch (error) {
    if (signal.aborted) throw timedOut('answer');
    // The connection broke: give the process a moment to report its exit, then call it a crash.
    await Promise.race([exited, new Promise((r) => setTimeout(r, 200))]);
    throw crashed((error as Error).message);
  }
}

function handleFor(child: ChildProcess, port: number, exit: ReturnType<typeof exitOf>): SidecarHandle {
  const exited = exit.then(({ code, detail }) => ({ code, detail }));
  return {
    port,
    exited,
    request: (path, init) => request(port, exited, path, init),
    kill() {
      // Closing stdin ends the sidecar cleanly; the signal is the backstop.
      child.stdin?.end();
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
    },
  };
}

/** Spawn the sidecar (no shell), wait for its handshake line, and talk to it over 127.0.0.1. */
export function processLauncher(options: { command: (settings: { model: SttModel; device: SttDevice }) => LaunchCommand; handshakeMs?: number }): SidecarLauncher {
  return {
    async launch(settings) {
      const { argv, cwd, env } = options.command(settings);
      const child = spawn(argv[0]!, argv.slice(1), { cwd, env, shell: false, stdio: ['pipe', 'pipe', 'pipe'] });
      child.stdin.on('error', () => undefined);
      let stderr = '';
      child.stderr.on('data', (chunk: Buffer) => (stderr = (stderr + chunk.toString()).slice(-STDERR_TAIL)));
      const exit = exitOf(child, () => stderr);
      let timer: NodeJS.Timeout | undefined;
      const timeout = new Promise<'timeout'>((resolve) => (timer = setTimeout(() => resolve('timeout'), options.handshakeMs ?? HANDSHAKE_MS)));
      const first = await Promise.race([readHandshake(child), exit.then((e) => ({ exit: e })), timeout]);
      clearTimeout(timer);
      if (first !== undefined && first !== 'timeout' && 'port' in first) return handleFor(child, first.port, exit);
      child.kill('SIGKILL');
      if (first === 'timeout') throw timedOut('start');
      if (first !== undefined && 'failure' in first) throw first.failure;
      throw startFailure(first !== undefined && 'exit' in first ? first.exit : await exit);
    },
  };
}
