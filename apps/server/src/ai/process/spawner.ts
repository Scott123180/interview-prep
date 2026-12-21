import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

export interface ExitInfo {
  /** Exit code; null when the process was killed by a signal or never started. */
  code: number | null;
  /** The executable was not found (not installed). */
  notFound: boolean;
}

/** A running CLI process: stdin in, stdout lines out. The seam every adapter test replaces. */
export interface CliProcess {
  write(text: string): void;
  endInput(): void;
  /** Stdout, one line at a time; ends when the process closes its output. */
  readonly lines: AsyncIterator<string>;
  readonly exit: Promise<ExitInfo>;
  /** SIGTERM, then SIGKILL after a grace period. Safe to call more than once. */
  kill(): void;
}

export interface SpawnOptions {
  cwd: string;
  env: Record<string, string>;
}

export interface CliSpawner {
  spawn(argv: readonly string[], options: SpawnOptions): CliProcess;
}

const SCRUBBED_PREFIXES = ['ANTHROPIC_', 'CLAUDE_CODE_', 'GEMINI_', 'GOOGLE_GENAI_'];
const SCRUBBED_KEYS = new Set(['CLAUDECODE', 'CLAUDE_PID', 'CLAUDE_EFFORT', 'GOOGLE_API_KEY', 'GOOGLE_APPLICATION_CREDENTIALS']);
const KILL_GRACE_MS = 2000;

/** The environment minus anything that could switch a CLI to API-key billing or attach it to a parent session. */
export function scrubEnv(env: Readonly<Record<string, string | undefined>>): Record<string, string> {
  const kept: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined || SCRUBBED_KEYS.has(key) || SCRUBBED_PREFIXES.some((p) => key.startsWith(p))) continue;
    kept[key] = value;
  }
  return kept;
}

/** The real spawner: no shell, stderr discarded (CLI logs are never read or kept). */
export const nodeSpawner: CliSpawner = {
  spawn(argv, { cwd, env }) {
    const child = spawn(argv[0]!, argv.slice(1), { cwd, env, shell: false, stdio: ['pipe', 'pipe', 'ignore'] });
    child.stdin.on('error', () => undefined); // a CLI that exits early closes its stdin; the exit tells the story
    const exit = new Promise<ExitInfo>((resolve) => {
      child.once('error', (error: NodeJS.ErrnoException) => resolve({ code: null, notFound: error.code === 'ENOENT' }));
      child.once('close', (code) => resolve({ code, notFound: false }));
    });
    const lines = createInterface({ input: child.stdout, crlfDelay: Infinity })[Symbol.asyncIterator]();
    return {
      write: (text) => void child.stdin.write(text),
      endInput: () => child.stdin.end(),
      lines,
      exit,
      kill() {
        if (child.exitCode !== null || child.signalCode !== null) return;
        child.kill('SIGTERM');
        setTimeout(() => child.exitCode === null && child.signalCode === null && child.kill('SIGKILL'), KILL_GRACE_MS).unref();
      },
    };
  },
};
