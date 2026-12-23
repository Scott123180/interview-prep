import { type ChildProcess, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFile, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type CodingProblem,
  type CodingTest,
  cut,
  displayArgs,
  displayValue,
  type Language,
  RUN_OUTPUT_MAX,
  type RunResult,
  type RunStatus,
  type RunTestResult,
  type RuntimesView,
  SOLUTION_FILES,
} from '@interview-prep/shared';
import { PYTHON_MISSING, type PythonInfo } from './python.ts';

/**
 * Runs the person's code against a problem's tests in a child process (research R2, R3).
 * Best-effort isolation for their own code on their own machine, not a security boundary (D-350).
 */

export interface RunInput {
  language: Language;
  code: string;
  fn: string;
  compare: CodingProblem['compare'];
  examples: readonly CodingTest[];
  /** Empty for Run; the problem's hidden tests for Submit. */
  hidden: readonly CodingTest[];
}

export interface RunLimits {
  timeoutMs: number;
  memoryMb: number;
  /** Printed output kept per run; past it the program is stopped. */
  outputBytes: number;
}

export type RunOutcome = Omit<RunResult, 'mode' | 'atMs' | 'auto'>;

export interface CodeRunner {
  run(input: RunInput): Promise<RunOutcome>;
  runtimes(): Promise<RuntimesView>;
}

export interface RunnerOptions {
  python: () => Promise<PythonInfo | undefined>;
  limits: RunLimits;
  /** Where run folders are made; the system temp folder by default. */
  tempRoot?: () => string;
}

const HARNESS: Record<Language, string> = { python: 'harness.py', typescript: 'harness.mjs' };
const harnessFile = (language: Language) => fileURLToPath(new URL(`./harness/${HARNESS[language]}`, import.meta.url));
/** Protocol lines are not the person's output, but are capped too (30 tests × a few KB). */
const PROTOCOL_MAX = 1024 * 1024;
const MINIMAL_PATH = '/usr/local/bin:/usr/bin:/bin';

interface HarnessLine {
  i?: number;
  load?: string;
  passed?: boolean;
  actual?: string | null;
  stdout?: string;
  error?: string | null;
  ms?: number;
}

interface Collected {
  lines: HarnessLine[];
  output: string;
  stopped: 'timeout' | 'output_limit' | null;
  code: number | null;
  stderr: string;
  durationMs: number;
}

function command(language: Language, python: PythonInfo | undefined, dir: string, limits: RunLimits): { file: string; args: string[] } {
  if (language === 'python') return { file: python!.path, args: ['-I', '-S', '-B', '-X', 'utf8', HARNESS.python] };
  const permission = ['--permission', `--allow-fs-read=${dir}`, `--allow-fs-write=${dir}`];
  return { file: process.execPath, args: [...permission, '--experimental-strip-types', `--max-old-space-size=${limits.memoryMb}`, '--disable-warning=ExperimentalWarning', HARNESS.typescript] };
}

function killGroup(child: ChildProcess): void {
  try {
    // A negative pid signals the whole process group the detached child leads.
    if (process.platform !== 'win32' && child.pid !== undefined) process.kill(-child.pid, 'SIGKILL');
    else child.kill('SIGKILL');
  } catch {
    child.kill('SIGKILL');
  }
}

/** Reads the child's output: protocol lines by nonce, the rest as printed output, both capped. */
function collect(child: ChildProcess, nonce: string, limits: RunLimits): Promise<Collected> {
  const started = Date.now();
  const marker = `@@${nonce} `;
  const state = { lines: [] as HarnessLine[], output: '', protocol: 0, pending: '', stderr: '', stopped: null as Collected['stopped'] };
  const stop = (why: NonNullable<Collected['stopped']>) => {
    state.stopped ??= why;
    killGroup(child);
  };
  const timer = setTimeout(() => stop('timeout'), limits.timeoutMs);
  const addOutput = (text: string) => {
    state.output += text;
    if (Buffer.byteLength(state.output) > limits.outputBytes) stop('output_limit');
  };
  child.stdout!.setEncoding('utf8').on('data', (chunk: string) => {
    const parts = (state.pending + chunk).split('\n');
    state.pending = parts.pop()!;
    for (const line of parts) readLine(line);
    if (state.pending.length > limits.outputBytes && !state.pending.startsWith(marker)) addOutput(state.pending.slice(0, limits.outputBytes + 1));
  });
  function readLine(line: string) {
    if (!line.startsWith(marker)) return addOutput(`${line}\n`);
    state.protocol += line.length;
    if (state.protocol > PROTOCOL_MAX) return stop('output_limit');
    try {
      state.lines.push(JSON.parse(line.slice(marker.length)) as HarnessLine);
    } catch {
      addOutput(`${line}\n`);
    }
  }
  child.stderr!.setEncoding('utf8').on('data', (chunk: string) => {
    state.stderr = cut(state.stderr + chunk, RUN_OUTPUT_MAX);
    addOutput(chunk);
  });
  return new Promise((resolve) => {
    // A spawn failure (the interpreter gone, too many processes) emits 'error', maybe without 'close':
    // without a listener it would crash the server, and the run would never settle.
    child.on('error', (error: Error) => {
      clearTimeout(timer);
      resolve({ lines: state.lines, output: state.output, stopped: state.stopped, code: null, stderr: cut(`${state.stderr}${error.message}`, RUN_OUTPUT_MAX), durationMs: Date.now() - started });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (state.pending && !state.pending.startsWith(marker)) state.output += state.pending;
      resolve({ lines: state.lines, output: state.output, stopped: state.stopped, code, stderr: state.stderr, durationMs: Date.now() - started });
    });
  });
}

/** One visible or hidden test's result from its harness line (or why it has none). */
function testResult(test: CodingTest, index: number, line: HarnessLine | undefined, missing: string): RunTestResult {
  const base = { name: test.name ?? `Example ${index + 1}`, input: displayArgs(test.args), expected: displayValue(test.expected) };
  if (!line) return { ...base, actual: null, passed: false, stdout: '', error: missing, ms: 0 };
  return { ...base, actual: line.actual ?? null, passed: line.passed === true, stdout: line.stdout ?? '', error: line.error ?? null, ms: line.ms ?? 0 };
}

function statusOf(c: Collected, load: string | undefined, expected: number): RunStatus {
  if (c.stopped) return c.stopped;
  if (load !== undefined) return 'load_error';
  if (/heap out of memory|MemoryError|Allocation failed/i.test(c.stderr)) return 'memory';
  const reported = c.lines.filter((l) => l.i !== undefined).length;
  return reported < expected || (c.code !== 0 && c.code !== null) ? 'crashed' : 'completed';
}

function messageOf(status: RunStatus, c: Collected, load: string | undefined, limits: RunLimits): string | null {
  switch (status) {
    case 'timeout':
      return `Stopped after ${limits.timeoutMs / 1000} s: your code took too long (an infinite loop, or too slow for the input).`;
    case 'output_limit':
      return `Stopped: your code printed more than ${Math.round(limits.outputBytes / 1024)} KB.`;
    case 'memory':
      return `Stopped: your code used more memory than allowed (${limits.memoryMb} MB).`;
    case 'load_error':
      return load ?? 'Your code could not be loaded.';
    case 'crashed':
      return `The run stopped unexpectedly (exit code ${c.code ?? 'none'}). ${cut(c.stderr.trim().split('\n').slice(-3).join(' '), 300)}`.trim();
    default:
      return null;
  }
}

/** The run's outcome from what the harness reported (research R3). */
function outcome(input: RunInput, c: Collected, limits: RunLimits): RunOutcome {
  const all = [...input.examples, ...input.hidden];
  const load = c.lines.find((l) => l.load !== undefined)?.load;
  const status = statusOf(c, load, all.length);
  const byIndex = new Map(c.lines.filter((l) => l.i !== undefined).map((l) => [l.i!, l]));
  const firstMissing = all.findIndex((_, i) => !byIndex.has(i));
  const missing = (i: number) => (load !== undefined ? 'Not run: the code did not load.' : status === 'timeout' && i === firstMissing ? 'Stopped at the time limit.' : 'Not run.');
  const results = all.map((t, i) => testResult(t, i, byIndex.get(i), missing(i)));
  const visible = results.slice(0, input.examples.length);
  const hidden = results.slice(input.examples.length);
  return {
    language: input.language,
    status,
    message: messageOf(status, c, load, limits),
    tests: visible,
    passed: visible.filter((t) => t.passed).length,
    total: visible.length,
    hidden: input.hidden.length === 0 ? null : { passed: hidden.filter((t) => t.passed).length, total: hidden.length },
    output: cut(c.output, RUN_OUTPUT_MAX),
    durationMs: c.durationMs,
  };
}

const missingPython = (input: RunInput): RunOutcome => ({
  language: input.language,
  status: 'runtime_missing',
  message: PYTHON_MISSING,
  tests: [],
  passed: 0,
  total: input.examples.length,
  hidden: input.hidden.length === 0 ? null : { passed: 0, total: input.hidden.length },
  output: '',
  durationMs: 0,
});

/** Writes the code and the harness to a fresh folder, runs it, and always removes the folder. */
async function runIn(root: string, input: RunInput, python: PythonInfo | undefined, limits: RunLimits): Promise<RunOutcome> {
  const dir = await realpath(await mkdtemp(join(root, 'interview-prep-run-')));
  try {
    await writeFile(join(dir, SOLUTION_FILES[input.language]), input.code);
    await copyFile(harnessFile(input.language), join(dir, HARNESS[input.language]));
    const nonce = randomBytes(12).toString('hex');
    const { file, args } = command(input.language, python, dir, limits);
    const env = { PATH: MINIMAL_PATH, HOME: dir, LANG: 'C.UTF-8' };
    const child = spawn(file, args, { cwd: dir, env, detached: process.platform !== 'win32', stdio: ['pipe', 'pipe', 'pipe'] });
    const collected = collect(child, nonce, limits);
    const config = { nonce, fn: input.fn, compare: input.compare, tests: [...input.examples, ...input.hidden].map((t) => ({ args: t.args, expected: t.expected })), memory_bytes: limits.memoryMb * 2 * 1024 * 1024 };
    child.stdin!.on('error', () => undefined);
    child.stdin!.end(JSON.stringify(config));
    return outcome(input, await collected, limits);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export function createRunner(options: RunnerOptions): CodeRunner {
  const root = options.tempRoot ?? tmpdir;
  return {
    async run(input) {
      const python = input.language === 'python' ? await options.python() : undefined;
      if (input.language === 'python' && !python) return missingPython(input);
      return runIn(root(), input, python, options.limits);
    },
    async runtimes() {
      const python = await options.python();
      return {
        python: python ? { available: true, version: python.version, message: null } : { available: false, version: null, message: PYTHON_MISSING },
        typescript: { available: true, version: process.versions.node, message: null },
      };
    },
  };
}
