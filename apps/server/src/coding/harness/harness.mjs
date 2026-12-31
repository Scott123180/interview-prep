// Test harness for coding rounds in TypeScript and JavaScript (021, 033 research R5).
//
// Runs inside the run's container. Reads {"fn", "tests"} from stdin, imports solution.ts (Node
// strips the types) or solution.js, and calls the exported function once per test. Each result is
// one line on stdout, "@@<NONCE> <json>" with the value as JSON; the server compares it. The
// container is the isolation boundary (docs/decisions.md D-523, D-525).
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

const STDOUT_MAX = 4096;
const file = process.argv[2] === 'ts' ? 'solution.ts' : 'solution.js';
const config = JSON.parse(readFileSync(0, 'utf8'));
const nonce = process.env.NONCE;
const writeOut = process.stdout.write.bind(process.stdout);
const writeErr = process.stderr.write.bind(process.stderr);
const consoleMethods = ['log', 'info', 'warn', 'error', 'debug', 'trace', 'dir', 'table'];
const realConsole = Object.fromEntries(consoleMethods.map((m) => [m, console[m]]));

const emit = (payload) => writeOut(`@@${nonce} ${JSON.stringify(payload)}\n`);
const cut = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

function capture() {
  let text = '';
  let dropped = false;
  const add = (piece) => {
    const room = STDOUT_MAX - text.length;
    if (piece.length > room) dropped = true;
    if (room > 0) text += piece.slice(0, room);
    return true;
  };
  const format = (args) => `${args.map((a) => (typeof a === 'string' ? a : safeJson(a))).join(' ')}\n`;
  for (const m of consoleMethods) console[m] = (...args) => add(format(args));
  process.stdout.write = (chunk) => add(String(chunk));
  process.stderr.write = (chunk) => add(String(chunk));
  return () => {
    for (const m of consoleMethods) console[m] = realConsole[m];
    process.stdout.write = writeOut;
    process.stderr.write = writeErr;
    return dropped ? `${text}\n… (output cut)` : text;
  };
}

/** JSON with a space after commas and colons, like Python's json.dumps (shared spacedJson). */
function spacedJson(value) {
  if (Array.isArray(value)) return `[${value.map(spacedJson).join(', ')}]`;
  if (value !== null && typeof value === 'object') return `{${Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${spacedJson(v)}`).join(', ')}}`;
  return JSON.stringify(value) ?? String(value);
}

function safeJson(value) {
  try {
    return spacedJson(value);
  } catch {
    return String(value);
  }
}

function normalize(value) {
  if (value === undefined) return null;
  if (value instanceof Set) return [...value].map(normalize).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  if (value instanceof Map) return Object.fromEntries([...value].map(([k, v]) => [String(k), normalize(v)]));
  return JSON.parse(JSON.stringify(value, (_key, v) => (v instanceof Set ? [...v] : v instanceof Map ? Object.fromEntries(v) : v)) ?? 'null');
}

function describe(error) {
  if (!(error instanceof Error)) return `Thrown: ${cut(safeJson(error), 1000)}`;
  const line = new RegExp(`${file.replace('.', '\\.')}:(\\d+)`).exec(error.stack ?? '')?.[1];
  return `${cut(`${error.name}: ${error.message}`, 1000)}${line ? ` (line ${line})` : ''}`;
}

async function load() {
  const module = await import(new URL(`./${file}`, import.meta.url).href);
  const fn = module[config.fn] ?? (typeof module.default === 'function' && module.default.name === config.fn ? module.default : undefined);
  if (typeof fn !== 'function') throw new ReferenceError(`Export a function named ${config.fn} (export function ${config.fn}(…) { … }).`);
  return fn;
}

async function runTest(fn, args) {
  const stop = capture();
  let value = null;
  let error = null;
  const start = performance.now();
  try {
    let result = fn(...structuredClone(args));
    if (result instanceof Promise) result = await result;
    value = normalize(result);
  } catch (e) {
    error = e;
  }
  const ms = performance.now() - start;
  return { value, error, ms, printed: stop() };
}

let fn;
try {
  fn = await load();
} catch (error) {
  emit({ load: error instanceof ReferenceError && error.message.startsWith('Export a function') ? error.message : describe(error) });
  process.exit(0);
}
for (const [i, args] of config.tests.entries()) {
  const { value, error, ms, printed } = await runTest(fn, args);
  emit({ i, ...(error ? {} : { value }), stdout: printed, error: error ? describe(error) : null, ms: Math.round(ms * 1000) / 1000 });
}
