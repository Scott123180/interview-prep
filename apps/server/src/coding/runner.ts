import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmod, copyFile, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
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
  languageSignature,
  nodeResult,
  resultMatches,
  RUN_OUTPUT_MAX,
  type RunResult,
  type RunStatus,
  type RunTestResult,
  type Signature,
  typeText,
} from '@interview-prep/shared';
import { collect, type Collected, type HarnessLine } from './collect.ts';
import { killArgs, runArgs } from './command.ts';
import type { RunLimits } from './config.ts';
import type { RuntimeInfo } from './detect.ts';
import type { Exec } from './exec.ts';
import { type LanguageRun, languageRun, runScript } from './languages.ts';

/**
 * Runs the person's code against a problem's tests in a fresh container (033, research R2-R5):
 * no network, read-only system, the code mounted read-only, an unprivileged user, limits on time,
 * memory, processes and output. The host's own toolchains are never used (D-517).
 */

export interface RunInput {
  language: Language;
  code: string;
  fn: string;
  /** The neutral signature; the typed languages need it, the 021 form has none. */
  signature: Signature | null;
  compare: CodingProblem['compare'];
  examples: readonly CodingTest[];
  /** Empty for Run; the problem's hidden tests for Submit. */
  hidden: readonly CodingTest[];
}

export type RunOutcome = Omit<RunResult, 'mode' | 'atMs' | 'auto'>;

export interface CodeRunner {
  run(input: RunInput): Promise<RunOutcome>;
}

/** Where a language runs now, or why it cannot (no container tool, image not set up). */
export type Prepared = { ok: true; runtime: RuntimeInfo; image: string } | { ok: false; message: string };

export interface RunnerOptions {
  prepare: (language: Language) => Promise<Prepared>;
  /** Told when a container could not start, so the image and tool are checked again. */
  onStartFailure?: () => void;
  limits: RunLimits;
  exec: Exec;
  /** Where run folders are made; the system temp folder by default. */
  tempRoot?: () => string;
}

const harnessFile = (name: string) => fileURLToPath(new URL(`./harness/${name}`, import.meta.url));
/** The tool's own exit code when the container could not start (Podman and Docker). */
const TOOL_FAILED = 125;
const KILLED = 137;
const MEMORY = /heap out of memory|MemoryError|OutOfMemoryError|std::bad_alloc|runtime: out of memory|NoMemoryError|Allocation failed/i;
const COMPILE_MESSAGE_MAX = 3000;

/** What the harness reads on stdin: the tests' arguments and, for a neutral signature, the parameter and return types so dynamic languages can build and check nodes (034). */
export function harnessConfig(input: Pick<RunInput, 'fn' | 'signature' | 'examples' | 'hidden'>, memoryMb: number) {
  const tests = [...input.examples, ...input.hidden].map((t) => t.args);
  const types = input.signature?.params.map((p) => typeText(p.type));
  const returns = input.signature ? typeText(input.signature.returns) : undefined;
  return { fn: input.fn, tests, memory_bytes: memoryMb * 2 * 1024 * 1024, ...(types ? { types, returns } : {}) };
}

/** A harness's value as the server compares it: no node reads as `[]` where the signature returns a node (D-536). */
export const harnessValue = (value: unknown, signature: Signature | null) => nodeResult(value, signature?.returns);

function testResult(test: CodingTest, index: number, line: HarnessLine | undefined, missing: string, input: RunInput): RunTestResult {
  const base = { name: test.name ?? `Example ${index + 1}`, input: displayArgs(test.args), expected: displayValue(test.expected) };
  if (!line) return { ...base, actual: null, passed: false, stdout: '', error: missing, ms: 0 };
  const has = 'value' in line && !line.error;
  const value = has ? harnessValue(line.value, input.signature) : null;
  return { ...base, actual: has ? displayValue(value) : null, passed: has && resultMatches(value, test.expected, input.compare), stdout: line.stdout ?? '', error: line.error ?? null, ms: line.ms ?? 0 };
}

interface Reading {
  c: Collected;
  load: string | undefined;
  compiled: boolean;
  started: boolean;
}

function statusOf({ c, load, compiled, started }: Reading, expected: number): RunStatus {
  if (c.stopped) return c.stopped === 'output_limit' ? 'output_limit' : 'timeout';
  if (!compiled || load !== undefined) return 'load_error';
  if (!started && (c.code === TOOL_FAILED || c.code === null)) return 'runtime_missing';
  if (c.code === KILLED || MEMORY.test(c.stderr)) return 'memory';
  const reported = c.lines.filter((l) => l.i !== undefined).length;
  return reported < expected || (c.code !== 0 && c.code !== null) ? 'crashed' : 'completed';
}

/** The compiler's message as the person reads it: paths of the run folder removed, the generated files explained. */
function compileMessage(stderr: string, input: RunInput, run: LanguageRun): string {
  const text = stderr
    .split('\n')
    .filter((l) => !l.startsWith('# command-line-arguments'))
    .map((l) => l.replaceAll('/src/', '').replace(/^\.\//, ''))
    .join('\n')
    .trim();
  const glue = run.glue.some((f) => text.includes(f)) && input.signature ? ` Keep the signature: ${languageSignature(input.language, input.signature)}.` : '';
  return `Your code did not compile.${glue}\n${cut(text, COMPILE_MESSAGE_MAX)}`;
}

function messageOf(status: RunStatus, r: Reading, input: RunInput, run: LanguageRun, limits: RunLimits): string | null {
  switch (status) {
    case 'timeout':
      return r.c.stopped === 'compile_timeout'
        ? `Stopped after ${limits.compileTimeoutMs / 1000} s: compiling took too long.`
        : `Stopped after ${limits.timeoutMs / 1000} s: your code took too long (an infinite loop, or too slow for the input).`;
    case 'output_limit':
      return `Stopped: your code printed more than ${Math.round(limits.outputBytes / 1024)} KB.`;
    case 'memory':
      return `Stopped: your code used more memory than allowed (${limits.memoryMb} MB).`;
    case 'load_error':
      return r.compiled ? (r.load ?? 'Your code could not be loaded.') : compileMessage(r.c.stderr, input, run);
    case 'runtime_missing':
      return `The container could not start: ${cut(r.c.stderr.trim().split('\n')[0] ?? '', 300)}. Check Settings › Code runner.`;
    case 'crashed':
      return `The run stopped unexpectedly (exit code ${r.c.code ?? 'none'}). ${cut(r.c.stderr.trim().split('\n').slice(-3).join(' '), 300)}`.trim();
    default:
      return null;
  }
}

/** The run's outcome from what the harness reported; the server compares every value (D-525). */
function outcome(input: RunInput, c: Collected, run: LanguageRun, limits: RunLimits): RunOutcome {
  const all = [...input.examples, ...input.hidden];
  const reading: Reading = { c, load: c.lines.find((l) => l.load !== undefined)?.load, compiled: !c.lines.some((l) => l.compile === false), started: c.lines.some((l) => l.started) };
  const status = statusOf(reading, all.length);
  const byIndex = new Map(c.lines.filter((l) => l.i !== undefined).map((l) => [l.i!, l]));
  const firstMissing = all.findIndex((_, i) => !byIndex.has(i));
  const notRun = status === 'load_error' ? 'Not run: the code did not load.' : 'Not run.';
  const missing = (i: number) => (status === 'timeout' && i === firstMissing && reading.started ? 'Stopped at the time limit.' : notRun);
  const results = all.map((t, i) => testResult(t, i, byIndex.get(i), missing(i), input));
  const visible = results.slice(0, input.examples.length);
  const hidden = results.slice(input.examples.length);
  const stderr = status === 'load_error' || status === 'runtime_missing' ? '' : c.stderr;
  return {
    language: input.language,
    status,
    message: messageOf(status, reading, input, run, limits),
    tests: visible,
    passed: visible.filter((t) => t.passed).length,
    total: visible.length,
    hidden: input.hidden.length === 0 ? null : { passed: hidden.filter((t) => t.passed).length, total: hidden.length },
    output: cut(`${c.output}${stderr}`, RUN_OUTPUT_MAX),
    durationMs: c.durationMs,
  };
}

const notAvailable = (input: RunInput, message: string): RunOutcome => ({
  language: input.language,
  status: 'runtime_missing',
  message,
  tests: [],
  passed: 0,
  total: input.examples.length,
  hidden: input.hidden.length === 0 ? null : { passed: 0, total: input.hidden.length },
  output: '',
  durationMs: 0,
});

/** A fresh folder the container can read: the solution, generated call code and the harness. */
async function writeRunFolder(root: string, run: LanguageRun): Promise<string> {
  const dir = await realpath(await mkdtemp(join(root, 'interview-prep-run-')));
  await chmod(dir, 0o755);
  for (const [name, text] of Object.entries(run.files)) await writeFile(join(dir, name), text, { mode: 0o644 });
  for (const name of run.harness) {
    await copyFile(harnessFile(name), join(dir, name));
    await chmod(join(dir, name), 0o644);
  }
  return dir;
}

async function runInContainer(options: RunnerOptions, prepared: Prepared & { ok: true }, input: RunInput, run: LanguageRun): Promise<RunOutcome> {
  const { limits, exec } = options;
  const dir = await writeRunFolder((options.tempRoot ?? tmpdir)(), run);
  try {
    const nonce = randomBytes(12).toString('hex');
    const name = `interview-prep-run-${nonce}`;
    const spec = { runtime: prepared.runtime, image: prepared.image, dir, name, owner: process.pid, limits, env: { NONCE: nonce, ...run.env }, script: runScript(run) };
    const child = spawn(prepared.runtime.bin, runArgs(spec), { stdio: ['pipe', 'pipe', 'pipe'] });
    const stop = () => void exec(prepared.runtime.bin, killArgs(prepared.runtime.tool, name), { timeoutMs: 15_000 }).then(() => child.kill('SIGKILL'));
    const collected = collect(child, nonce, limits, stop);
    const config = harnessConfig(input, limits.memoryMb);
    child.stdin!.on('error', () => undefined);
    child.stdin!.end(JSON.stringify(config));
    const result = outcome(input, await collected, run, limits);
    if (result.status === 'runtime_missing') options.onStartFailure?.();
    return result;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export function createRunner(options: RunnerOptions): CodeRunner {
  return {
    async run(input) {
      const prepared = await options.prepare(input.language);
      if (!prepared.ok) return notAvailable(input, prepared.message);
      const run = languageRun(input.language, input.code, input.signature, options.limits);
      if (typeof run === 'string') return notAvailable(input, run);
      return runInContainer(options, prepared, input, run);
    },
  };
}
