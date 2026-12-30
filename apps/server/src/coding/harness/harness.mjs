// Test harness for coding rounds (021, specs/021-coding-round/research.md R2-R3).
//
// Reads its configuration from stdin, then imports solution.ts from this folder (Node strips the
// types) and calls the exported function once per test. Each result is one line on stdout:
// "@@<nonce> <json>". Node runs with --permission: file access only inside this folder, no
// network, child processes or workers. Best-effort isolation for the person's own code on their
// own machine, not a security boundary (docs/decisions.md D-350).
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

const STDOUT_MAX = 4096;
const DISPLAY_MAX = 500;
const config = JSON.parse(readFileSync(0, 'utf8'));
const writeOut = process.stdout.write.bind(process.stdout);
const writeErr = process.stderr.write.bind(process.stderr);
const consoleMethods = ['log', 'info', 'warn', 'error', 'debug', 'trace', 'dir', 'table'];
const realConsole = Object.fromEntries(consoleMethods.map((m) => [m, console[m]]));

const emit = (payload) => writeOut(`@@${config.nonce} ${JSON.stringify(payload)}\n`);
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

function same(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a === b || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const ka = Object.keys(a).sort();
    const kb = Object.keys(b).sort();
    return ka.length === kb.length && ka.every((k, i) => k === kb[i] && same(a[k], b[k]));
  }
  return a === b;
}

function matches(actual, expected, compare) {
  if (compare === 'unordered' && Array.isArray(actual) && Array.isArray(expected)) {
    // Keys sorted, as Python's sort_keys: objects with the same keys in another order sort alike.
    const key = (v) => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
    const order = (list) => [...list].sort((x, y) => (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0));
    return same(order(actual), order(expected));
  }
  return same(actual, expected);
}

function describe(error) {
  if (!(error instanceof Error)) return `Thrown: ${cut(safeJson(error), 1000)}`;
  const line = /solution\.ts:(\d+)/.exec(error.stack ?? '')?.[1];
  return `${cut(`${error.name}: ${error.message}`, 1000)}${line ? ` (line ${line})` : ''}`;
}

async function load() {
  const module = await import(new URL('./solution.ts', import.meta.url).href);
  const fn = module[config.fn] ?? (typeof module.default === 'function' && module.default.name === config.fn ? module.default : undefined);
  if (typeof fn !== 'function') throw new ReferenceError(`Export a function named ${config.fn} (export function ${config.fn}(…) { … }).`);
  return fn;
}

async function runTest(fn, test) {
  const stop = capture();
  let actual = null;
  let error = null;
  const start = performance.now();
  try {
    let result = fn(...structuredClone(test.args));
    if (result instanceof Promise) result = await result;
    actual = normalize(result);
  } catch (e) {
    error = e;
  }
  const ms = performance.now() - start;
  return { actual, error, ms, printed: stop() };
}

let fn;
try {
  fn = await load();
} catch (error) {
  emit({ load: error instanceof ReferenceError && error.message.startsWith('Export a function') ? error.message : describe(error) });
  process.exit(0);
}
for (const [i, test] of config.tests.entries()) {
  const { actual, error, ms, printed } = await runTest(fn, test);
  const passed = error === null && matches(actual, test.expected, config.compare);
  emit({ i, passed, actual: error ? null : cut(safeJson(actual), DISPLAY_MAX), stdout: printed, error: error ? describe(error) : null, ms: Math.round(ms * 1000) / 1000 });
}
