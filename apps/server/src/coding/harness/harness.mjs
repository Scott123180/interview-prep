// Test harness for coding rounds in TypeScript and JavaScript (021, 033 research R5).
//
// Runs inside the run's container. Reads {"fn", "tests"} from stdin, imports solution.ts (Node
// strips the types) or solution.js, and calls the exported function once per test. Each result is
// one line on stdout, "@@<NONCE> <json>" with the value as JSON; the server compares it. The
// container is the isolation boundary (docs/decisions.md D-523, D-525). ListNode and TreeNode (034)
// are global classes: arguments are built from arrays where "types" says so, and returned nodes are
// written back as arrays.
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

const STDOUT_MAX = 4096;
const NODE_MAX = 100000;

class ListNode {
  constructor(val = 0, next = null) {
    this.val = val;
    this.next = next;
  }
}

class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

class NodeLimit extends Error {}
globalThis.ListNode = ListNode;
globalThis.TreeNode = TreeNode;

const buildList = (values) => values.reduceRight((next, val) => new ListNode(val, next), null);

/** A tree from its level order, with null for a missing child. */
function buildTree(values) {
  if (values.length === 0) return null;
  const root = new TreeNode(values[0]);
  const queue = [root];
  let i = 1;
  for (let q = 0; q < queue.length && i < values.length; q++) {
    for (const side of ['left', 'right']) {
      if (i < values.length && values[i] !== null) queue.push((queue[q][side] = new TreeNode(values[i])));
      i++;
    }
  }
  return root;
}

function toArgument(value, type) {
  if (type === 'ListNode') return buildList(value);
  if (type === 'TreeNode') return buildTree(value);
  if (type === 'ListNode[]' || type === 'TreeNode[]') return value.map((v) => toArgument(v, type.slice(0, -2)));
  return value;
}

function listValues(head) {
  const values = [];
  for (let n = head; n !== null && n !== undefined; n = n.next) {
    if (values.length >= NODE_MAX) throw new NodeLimit(`The returned list has a cycle or more than ${NODE_MAX} nodes.`);
    values.push(n.val);
  }
  return values;
}

function treeValues(root) {
  const values = [];
  const queue = [root];
  for (let q = 0; q < queue.length; q++) {
    if (queue.length > 2 * NODE_MAX + 1) throw new NodeLimit(`The returned tree has a cycle or more than ${NODE_MAX} nodes.`);
    const node = queue[q];
    if (node === null || node === undefined) {
      values.push(null);
      continue;
    }
    values.push(node.val);
    queue.push(node.left, node.right);
  }
  while (values.length > 0 && values.at(-1) === null) values.pop();
  return values;
}

const NODE_CLASSES = { ListNode, TreeNode };

/** Where the signature returns a node, the value is that node or null: a plain array does not pass. */
function checkReturn(value, returns) {
  const many = returns === 'ListNode[]' || returns === 'TreeNode[]';
  const cls = NODE_CLASSES[many ? returns.slice(0, -2) : returns];
  if (!cls) return;
  const isNode = (v) => v === null || v === undefined || v instanceof cls;
  const ok = many ? Array.isArray(value) && value.every(isNode) : isNode(value);
  if (!ok) throw new NodeLimit(`Return ${many ? `an array of ${cls.name} (null for no node)` : `a ${cls.name} (or null for no node)`}, not ${Array.isArray(value) ? 'an array' : typeof value}.`);
}

const nodeValues = (v) => (v instanceof ListNode ? listValues(v) : v instanceof TreeNode ? treeValues(v) : v);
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
  if (value instanceof ListNode || value instanceof TreeNode) return nodeValues(value);
  if (value instanceof Set) return [...value].map(normalize).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  if (value instanceof Map) return Object.fromEntries([...value].map(([k, v]) => [String(k), normalize(v)]));
  return JSON.parse(JSON.stringify(value, (_key, v) => (v instanceof Set ? [...v] : v instanceof Map ? Object.fromEntries(v) : nodeValues(v))) ?? 'null');
}

function describe(error) {
  if (error instanceof NodeLimit) return error.message;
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
    const cloned = structuredClone(args);
    let result = fn(...(config.types ? cloned.map((a, i) => toArgument(a, config.types[i])) : cloned));
    if (result instanceof Promise) result = await result;
    if (config.returns) checkReturn(result, config.returns);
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
