import type { ChildProcess } from 'node:child_process';
import { cut, RUN_OUTPUT_MAX } from '@interview-prep/shared';

/**
 * Reads a run container's output (021 research R3, 033 R5): lines starting `@@<nonce> ` are the
 * harness's JSON, everything else is printed output; both are capped. The start marker switches
 * from the compile limit to the run's time limit.
 */

export interface HarnessLine {
  i?: number;
  load?: string;
  started?: boolean;
  compile?: boolean;
  value?: unknown;
  stdout?: string;
  error?: string | null;
  ms?: number;
}

export type StopReason = 'timeout' | 'compile_timeout' | 'output_limit';

export interface Collected {
  lines: HarnessLine[];
  output: string;
  stopped: StopReason | null;
  code: number | null;
  stderr: string;
  durationMs: number;
}

export interface CollectLimits {
  timeoutMs: number;
  compileTimeoutMs: number;
  outputBytes: number;
}

/** Protocol lines are not the person's output, but are capped too (40 tests × a few KB). */
const PROTOCOL_MAX = 1024 * 1024;
/** Compiler messages kept for the load error. */
const STDERR_MAX = 64 * 1024;

export function collect(child: ChildProcess, nonce: string, limits: CollectLimits, stop: () => void): Promise<Collected> {
  const started = Date.now();
  const marker = `@@${nonce} `;
  const state = { lines: [] as HarnessLine[], output: '', protocol: 0, pending: '', stderr: '', stderrBytes: 0, running: false, stopped: null as StopReason | null };
  let timer: ReturnType<typeof setTimeout>;
  const halt = (why: StopReason) => {
    if (state.stopped) return;
    state.stopped = why;
    clearTimeout(timer);
    stop();
  };
  timer = setTimeout(() => halt('compile_timeout'), limits.compileTimeoutMs);
  const addOutput = (text: string) => {
    state.output += text;
    if (Buffer.byteLength(state.output) > limits.outputBytes) halt('output_limit');
  };
  function readLine(line: string) {
    if (!line.startsWith(marker)) return addOutput(`${line}\n`);
    state.protocol += line.length;
    if (state.protocol > PROTOCOL_MAX) return halt('output_limit');
    try {
      const parsed = JSON.parse(line.slice(marker.length)) as HarnessLine;
      if (parsed.started) state.running = true;
      if (parsed.started && !state.stopped) {
        clearTimeout(timer);
        timer = setTimeout(() => halt('timeout'), limits.timeoutMs);
      }
      state.lines.push(parsed);
    } catch {
      addOutput(`${line}\n`);
    }
  }
  child.stdout!.setEncoding('utf8').on('data', (chunk: string) => {
    const parts = (state.pending + chunk).split('\n');
    state.pending = parts.pop()!;
    for (const line of parts) readLine(line);
    if (state.pending.startsWith(marker)) {
      // A protocol line still without its newline (a huge return value) is capped too.
      if (state.protocol + state.pending.length > PROTOCOL_MAX) {
        halt('output_limit');
        state.pending = '';
      }
    } else if (state.pending.length > limits.outputBytes) addOutput(state.pending.slice(0, limits.outputBytes + 1));
  });
  child.stderr!.setEncoding('utf8').on('data', (chunk: string) => {
    state.stderr = cut(state.stderr + chunk, STDERR_MAX);
    // The program's error output counts in full (the kept text is cut); compiler messages before the start marker do not.
    if (state.running) state.stderrBytes += Buffer.byteLength(chunk);
    if (state.stderrBytes > limits.outputBytes * 4) halt('output_limit');
  });
  const done = (code: number | null, extra = '') => {
    clearTimeout(timer);
    if (state.pending && !state.pending.startsWith(marker)) state.output += state.pending;
    return { lines: state.lines, output: cut(state.output, RUN_OUTPUT_MAX * 4), stopped: state.stopped, code, stderr: `${state.stderr}${extra}`, durationMs: Date.now() - started };
  };
  return new Promise((resolve) => {
    // A spawn failure (the tool gone) emits 'error', maybe without 'close': without a listener it would crash the server.
    child.on('error', (error: Error) => resolve(done(null, error.message)));
    child.on('close', (code) => resolve(done(code)));
  });
}
