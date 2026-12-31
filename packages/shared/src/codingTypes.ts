import type { Language } from './codingLanguages.ts';

/**
 * The language-neutral signature of a coding problem (033, research R4, D-524):
 * `name(p: T, …) -> R` with `int`, `long`, `double`, `bool`, `string`, `T[]` and `map<string, T>`,
 * plus the node types `ListNode` and `TreeNode` alone or in a list (034, D-532). Every language's
 * signature and starter code, and the typed languages' call glue, come from it.
 */

export const SCALAR_TYPES = ['int', 'long', 'double', 'bool', 'string'] as const;
export type ScalarKind = (typeof SCALAR_TYPES)[number];
export const NODE_TYPES = ['ListNode', 'TreeNode'] as const;
export type NodeKind = (typeof NODE_TYPES)[number];
export type TypeRef = { kind: ScalarKind } | { kind: 'node'; node: NodeKind } | { kind: 'list'; of: TypeRef } | { kind: 'map'; of: TypeRef };
export interface Param {
  name: string;
  type: TypeRef;
}
export interface Signature {
  name: string;
  params: Param[];
  returns: TypeRef;
}

const ALLOWED = 'Use int, long, double, bool, string, T[] or map<string, T>, or ListNode and TreeNode.';
const NODE_PLACES = 'ListNode and TreeNode may be used alone or in a list (ListNode[], TreeNode[]).';
const SHAPE = 'Write the signature as name(p: T, …) -> R, for example minRooms(meetings: int[][]) -> int.';
const INT_MAX = 2 ** 31 - 1;

/** Words that cannot name a function or parameter because some language reserves them. */
const RESERVED = new Set(
  [
    // Python
    'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield',
    // JavaScript and TypeScript
    'case catch const debugger default delete do enum export extends function instanceof let new null static super switch this throw typeof var void implements interface package private protected public arguments eval',
    // Java
    'abstract boolean byte char final float goto int long native short strictfp synchronized throws transient volatile record',
    // C++
    'auto bool constexpr double explicit extern friend inline mutable namespace operator register signed sizeof struct template typedef typename union unsigned using virtual xor string vector',
    // Go
    'chan defer fallthrough func go map range select type',
    // Ruby
    'BEGIN END alias begin defined elsif end ensure module next nil redo rescue retry self then undef unless until when',
    // The harnesses' own names
    'main init call Solution Harness',
  ].join(' ').split(' '),
);

const isNode = (t: TypeRef) => t.kind === 'node';
const hasNode = (t: TypeRef): boolean => t.kind === 'node' || ((t.kind === 'list' || t.kind === 'map') && hasNode(t.of));

/** Reads `int[][]`, `map<string, string[]>`, `ListNode[]`…; returns the type, or a message naming the allowed types. */
export function parseType(text: string): TypeRef | string {
  const type = parseAnyType(text);
  if (typeof type === 'string' || !hasNode(type)) return type;
  return isNode(type) || (type.kind === 'list' && isNode(type.of)) ? type : `"${text.trim()}": ${NODE_PLACES}`;
}

function parseAnyType(text: string): TypeRef | string {
  const t = text.trim();
  if (t.endsWith('[]')) {
    const of = parseAnyType(t.slice(0, -2));
    return typeof of === 'string' ? of : { kind: 'list', of };
  }
  const map = /^map\s*<(.*)>$/.exec(t);
  if (map) {
    const comma = map[1]!.indexOf(',');
    if (comma < 0 || map[1]!.slice(0, comma).trim() !== 'string') return `"${t}": map keys are strings: map<string, T>.`;
    const of = parseAnyType(map[1]!.slice(comma + 1));
    return typeof of === 'string' ? of : { kind: 'map', of };
  }
  if ((NODE_TYPES as readonly string[]).includes(t)) return { kind: 'node', node: t as NodeKind };
  return (SCALAR_TYPES as readonly string[]).includes(t) ? { kind: t as ScalarKind } : `Unknown type "${t}". ${ALLOWED}`;
}

export function typeText(t: TypeRef): string {
  if (t.kind === 'list') return `${typeText(t.of)}[]`;
  if (t.kind === 'map') return `map<string, ${typeText(t.of)}>`;
  return t.kind === 'node' ? t.node : t.kind;
}

export function signatureText(s: Signature): string {
  return `${s.name}(${s.params.map((p) => `${p.name}: ${typeText(p.type)}`).join(', ')}) -> ${typeText(s.returns)}`;
}

/** Splits `a: int, b: map<string, int>` at the commas outside angle brackets. */
function splitParams(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const c of text) {
    if (c === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    depth += c === '<' ? 1 : c === '>' ? -1 : 0;
    current += c;
  }
  if (current.trim()) parts.push(current);
  return parts;
}

const nameProblem = (name: string, what: string) =>
  !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ? `The ${what} "${name}" is not a name: use letters, digits and _.` : RESERVED.has(name) ? `The ${what} "${name}" is reserved in one of the languages; choose another name.` : null;

function parseParam(text: string, seen: Set<string>): Param | string {
  const colon = text.indexOf(':');
  if (colon < 0) return `Give the parameter "${text.trim()}" a type, as in nums: int[]. ${ALLOWED}`;
  const name = text.slice(0, colon).trim();
  const problem = nameProblem(name, 'parameter');
  if (problem) return problem;
  if (seen.has(name)) return `The parameter "${name}" is named twice.`;
  seen.add(name);
  const type = parseType(text.slice(colon + 1));
  return typeof type === 'string' ? type : { name, type };
}

export type SignatureParse = { ok: true; signature: Signature } | { ok: false; error: string };

export function parseSignature(text: string): SignatureParse {
  const match = /^\s*([^\s(]+)\s*\((.*)\)\s*->\s*(.+?)\s*$/.exec(text);
  if (!match) return { ok: false, error: SHAPE };
  const problem = nameProblem(match[1]!, 'function name');
  if (problem) return { ok: false, error: problem };
  const seen = new Set<string>();
  const params: Param[] = [];
  for (const part of splitParams(match[2]!)) {
    const param = parseParam(part, seen);
    if (typeof param === 'string') return { ok: false, error: param };
    params.push(param);
  }
  const returns = parseType(match[3]!);
  if (typeof returns === 'string') return { ok: false, error: returns };
  return { ok: true, signature: { name: match[1]!, params, returns } };
}

const shown = (value: unknown) => JSON.stringify(value) ?? String(value);

function checkScalar(value: unknown, kind: ScalarKind): string | null {
  const bad = `expected ${kind}, got ${shown(value)}`;
  if (kind === 'string') return typeof value === 'string' ? null : bad;
  if (kind === 'bool') return typeof value === 'boolean' ? null : bad;
  if (typeof value !== 'number' || !Number.isFinite(value)) return bad;
  if (kind === 'double') return null;
  if (!Number.isInteger(value)) return bad;
  if (kind === 'int' && Math.abs(value) > INT_MAX) return `${shown(value)} is outside the int range; use long.`;
  return Number.isSafeInteger(value) ? null : `${shown(value)} is too large to be exact; keep long values within ±2^53.`;
}

/** A list as its int values; a tree as its level order with null for a missing child under a root (D-532). */
function checkNode(value: unknown, node: NodeKind, at: string): string | null {
  const fail = (message: string) => (at ? `${at}: ${message}` : message);
  if (!Array.isArray(value)) return fail(`expected ${node} (an array), got ${shown(value)}`);
  if (node === 'TreeNode' && value.length > 0 && value[0] === null) return fail("a tree's first value is its root and cannot be null");
  for (const [i, item] of value.entries()) {
    if (node === 'TreeNode' && item === null) continue;
    const problem = checkScalar(item, 'int');
    if (problem) return `${at}[${i}]: ${node === 'TreeNode' ? `expected int or null, got ${shown(item)}` : problem}`;
  }
  if (node === 'TreeNode') {
    // The harnesses write a tree back in this exact form, so anything else could never compare equal.
    if (value.length > 0 && value.at(-1) === null) return fail("a tree's level order ends with its last node, not null");
    let nodes = 0;
    for (const [i, item] of value.entries()) {
      if (i > 0 && Math.floor((i - 1) / 2) >= nodes) return `${at}[${i}]: this value has no parent node (a null earlier in the level order has no children)`;
      if (item !== null) nodes += 1;
    }
  }
  return null;
}

/** Null when the value fits the type, else where and why it does not (`[0][1]: expected int, got 2.5`). */
export function checkValue(value: unknown, type: TypeRef, at = ''): string | null {
  const fail = (message: string) => (at ? `${at}: ${message}` : message);
  if (type.kind === 'node') return checkNode(value, type.node, at);
  if (type.kind === 'list') {
    if (!Array.isArray(value)) return fail(`expected ${typeText(type)}, got ${shown(value)}`);
    for (const [i, item] of value.entries()) {
      const problem = checkValue(item, type.of, `${at}[${i}]`);
      if (problem) return problem;
    }
    return null;
  }
  if (type.kind === 'map') {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return fail(`expected ${typeText(type)}, got ${shown(value)}`);
    for (const [key, item] of Object.entries(value)) {
      const problem = checkValue(item, type.of, `${at}[${JSON.stringify(key)}]`);
      if (problem) return problem;
    }
    return null;
  }
  const problem = checkScalar(value, type.kind);
  return problem ? fail(problem) : null;
}

// Per-language type names and default values.

type Names = Record<ScalarKind, string> & { list: (of: string) => string; map: (of: string) => string };

const JAVA_BOXED: Record<ScalarKind, string> = { int: 'Integer', long: 'Long', double: 'Double', bool: 'Boolean', string: 'String' };

const NAMES: Record<Language, Names> = {
  python: { int: 'int', long: 'int', double: 'float', bool: 'bool', string: 'str', list: (of) => `list[${of}]`, map: (of) => `dict[str, ${of}]` },
  typescript: { int: 'number', long: 'number', double: 'number', bool: 'boolean', string: 'string', list: (of) => `${of}[]`, map: (of) => `Record<string, ${of}>` },
  javascript: { int: 'number', long: 'number', double: 'number', bool: 'boolean', string: 'string', list: (of) => `${of}[]`, map: (of) => `Record<string, ${of}>` },
  java: { int: 'int', long: 'long', double: 'double', bool: 'boolean', string: 'String', list: (of) => `${of}[]`, map: (of) => `Map<String, ${of}>` },
  cpp: { int: 'int', long: 'long long', double: 'double', bool: 'bool', string: 'string', list: (of) => `vector<${of}>`, map: (of) => `unordered_map<string, ${of}>` },
  go: { int: 'int', long: 'int64', double: 'float64', bool: 'bool', string: 'string', list: (of) => `[]${of}`, map: (of) => `map[string]${of}` },
  ruby: { int: 'Integer', long: 'Integer', double: 'Float', bool: 'Boolean', string: 'String', list: (of) => `Array<${of}>`, map: (of) => `Hash<String, ${of}>` },
};

const NODE_NAME: Record<Language, (node: NodeKind) => string> = {
  python: (n) => `${n} | None`,
  typescript: (n) => `${n} | null`,
  javascript: (n) => `${n} | null`,
  java: (n) => n,
  cpp: (n) => `${n}*`,
  go: (n) => `*${n}`,
  ruby: (n) => n,
};

/** The type as the language writes it: `int[][]` is `vector<vector<int>>` in C++, `[][]int` in Go. */
export function typeName(language: Language, t: TypeRef): string {
  const names = NAMES[language];
  if (t.kind === 'node') return NODE_NAME[language](t.node);
  if (t.kind === 'list' && t.of.kind === 'node' && (language === 'typescript' || language === 'javascript')) return `(${typeName(language, t.of)})[]`;
  if (t.kind === 'list') return names.list(typeName(language, t.of));
  if (t.kind === 'map') {
    if (language === 'java') return `Map<String, ${t.of.kind === 'list' || t.of.kind === 'map' || t.of.kind === 'node' ? typeName('java', t.of) : JAVA_BOXED[t.of.kind]}>`;
    return names.map(typeName(language, t.of));
  }
  return names[t.kind];
}

const SCALAR_DEFAULTS: Record<ScalarKind, string> = { int: '0', long: '0', double: '0.0', bool: 'false', string: '""' };

/** Java needs `new int[0][]` for an empty `int[][]`. */
function javaEmptyArray(t: TypeRef & { kind: 'list' }): string {
  let depth = 0;
  let inner: TypeRef = t;
  while (inner.kind === 'list') {
    depth += 1;
    inner = inner.of;
  }
  const base = inner.kind === 'map' ? 'HashMap' : inner.kind === 'node' ? inner.node : typeName('java', inner);
  return `new ${base}[0]${'[]'.repeat(depth - 1)}`;
}

const NO_NODE: Record<Language, string> = { python: 'None', typescript: 'null', javascript: 'null', java: 'null', cpp: 'nullptr', go: 'nil', ruby: 'nil' };

/** The value a starter returns, so it compiles and runs before any code is written. */
export function defaultValue(language: Language, t: TypeRef): string {
  if (t.kind === 'node') return NO_NODE[language];
  if (t.kind === 'list' || t.kind === 'map') {
    if (language === 'java') return t.kind === 'list' ? javaEmptyArray(t) : 'new HashMap<>()';
    if (language === 'go') return `${typeName('go', t)}{}`;
    if (language === 'cpp') return '{}';
    return t.kind === 'list' ? '[]' : '{}';
  }
  if (language === 'python' && t.kind === 'bool') return 'False';
  if (language === 'javascript' || language === 'typescript') return t.kind === 'double' ? '0' : SCALAR_DEFAULTS[t.kind];
  return SCALAR_DEFAULTS[t.kind];
}

const cppParam = (p: Param) => `${typeName('cpp', p.type)}${p.type.kind === 'list' || p.type.kind === 'map' ? '&' : ''} ${p.name}`;
const docTypes = (language: Language, s: Signature) => `${s.params.map((p) => ` · ${p.name}: ${typeName(language, p.type)}`).join('')} · returns ${typeName(language, s.returns)}`;
const names = (s: Signature) => s.params.map((p) => p.name).join(', ');

/** The signature as the problem panel shows it for one language. */
export function languageSignature(language: Language, s: Signature): string {
  const typed = (sep: string, nameFirst: boolean) => s.params.map((p) => (nameFirst ? `${p.name}${sep}${typeName(language, p.type)}` : `${typeName(language, p.type)} ${p.name}`)).join(', ');
  switch (language) {
    case 'python':
      return `def ${s.name}(${typed(': ', true)}) -> ${typeName('python', s.returns)}`;
    case 'typescript':
      return `function ${s.name}(${typed(': ', true)}): ${typeName('typescript', s.returns)}`;
    case 'javascript':
      return `function ${s.name}(${names(s)})${docTypes(language, s)}`;
    case 'ruby':
      return `def ${s.name}(${names(s)})${docTypes(language, s)}`;
    case 'java':
      return `public ${typeName('java', s.returns)} ${s.name}(${typed(' ', false)})`;
    case 'cpp':
      return `${typeName('cpp', s.returns)} ${s.name}(${s.params.map(cppParam).join(', ')})`;
    case 'go':
      return `func ${s.name}(${typed(' ', true)}) ${typeName('go', s.returns)}`;
  }
}

const jsDoc = (s: Signature) => ['/**', ...s.params.map((p) => ` * @param {${typeName('javascript', p.type)}} ${p.name}`), ` * @returns {${typeName('javascript', s.returns)}}`, ' */'];
const rubyDoc = (s: Signature) => [...s.params.map((p) => `# @param {${typeName('ruby', p.type)}} ${p.name}`), `# @return {${typeName('ruby', s.returns)}}`];

// The node classes the harnesses provide (D-536), shown as a comment above a starter that uses them.
const NODE_FIELDS: Record<NodeKind, string[]> = { ListNode: ['next'], TreeNode: ['left', 'right'] };
const cap = (w: string) => w[0]!.toUpperCase() + w.slice(1);

function nodeDefinition(language: Language, node: NodeKind): string[] {
  const fields = NODE_FIELDS[node];
  switch (language) {
    case 'python':
      return [`class ${node}:`, `    def __init__(self, val=0, ${fields.map((f) => `${f}=None`).join(', ')}):`, '        self.val = val', ...fields.map((f) => `        self.${f} = ${f}`)];
    case 'typescript':
      return [`class ${node} {`, '  val: number;', ...fields.map((f) => `  ${f}: ${node} | null;`), `  constructor(val = 0, ${fields.map((f) => `${f}: ${node} | null = null`).join(', ')})`, '}'];
    case 'javascript':
      return [`class ${node} {`, `  constructor(val = 0, ${fields.map((f) => `${f} = null`).join(', ')})`, `  // fields: val, ${fields.join(', ')}`, '}'];
    case 'java':
      return [`class ${node} {`, '    int val;', `    ${node} ${fields.join(', ')};`, `    ${node}() {}`, `    ${node}(int val) { this.val = val; }`, `    ${node}(int val, ${fields.map((f) => `${node} ${f}`).join(', ')}) { … }`, '}'];
    case 'cpp':
      return [`struct ${node} {`, '    int val;', `    ${node} ${fields.map((f) => `*${f}`).join(', ')};`, `    ${node}(int x = 0, ${fields.map((f) => `${node}* ${f} = nullptr`).join(', ')});`, '};'];
    case 'go':
      return [`type ${node} struct {`, '\tVal  int', ...fields.map((f) => `\t${cap(f).padEnd(4)} *${node}`), '}'];
    case 'ruby':
      return [`class ${node}`, `  attr_accessor :val, ${fields.map((f) => `:${f}`).join(', ')}`, `  def initialize(val = 0, ${fields.map((f) => `${f}_node = nil`).join(', ')})`, 'end'];
  }
}

const nodesOf = (s: Signature): NodeKind[] => {
  const found = new Set<NodeKind>();
  const visit = (t: TypeRef): void => {
    if (t.kind === 'node') found.add(t.node);
    else if (t.kind === 'list' || t.kind === 'map') visit(t.of);
  };
  [...s.params.map((p) => p.type), s.returns].forEach(visit);
  return NODE_TYPES.filter((n) => found.has(n));
};

/** The commented node definitions for a signature that uses node types; none otherwise. */
function nodeComment(language: Language, s: Signature): string[] {
  const nodes = nodesOf(s);
  if (nodes.length === 0) return [];
  const mark = language === 'python' || language === 'ruby' ? '#' : '//';
  const lines = ['Provided by the runner (do not define it again):', ...nodes.flatMap((n) => nodeDefinition(language, n))];
  return [...lines.map((l) => `${mark} ${l}`), ''];
}

/** A harness result where the signature says node: `null` (no node) reads as `[]` in every language (D-536). */
export function nodeResult(value: unknown, type: TypeRef | undefined): unknown {
  if (type?.kind === 'node') return value === null ? [] : value;
  if (type?.kind === 'list' && type.of.kind === 'node' && Array.isArray(value)) return value.map((v) => nodeResult(v, type.of));
  return value;
}

/** Starter code for one language: the function (or Solution method), the comment and a default return. */
export function starterCode(language: Language, s: Signature, todo: string): string {
  const value = defaultValue(language, s.returns);
  const nodes = nodeComment(language, s);
  const lines = ((): string[] => {
    switch (language) {
      case 'python':
        return [`${languageSignature('python', s)}:`, `    # ${todo}`, `    return ${value}`];
      case 'typescript':
        return [`export ${languageSignature('typescript', s)} {`, `  // ${todo}`, `  return ${value};`, '}'];
      case 'javascript':
        return [...jsDoc(s), `export function ${s.name}(${names(s)}) {`, `  // ${todo}`, `  return ${value};`, '}'];
      case 'ruby':
        return [...rubyDoc(s), `def ${s.name}(${names(s)})`, `  # ${todo}`, `  ${value}`, 'end'];
      case 'java':
        return ['import java.util.*;', '', ...nodes, 'class Solution {', `    ${languageSignature('java', s)} {`, `        // ${todo}`, `        return ${value};`, '    }', '}'];
      case 'cpp':
        return ['class Solution {', 'public:', `    ${languageSignature('cpp', s)} {`, `        // ${todo}`, `        return ${value};`, '    }', '};'];
      case 'go':
        return [`${languageSignature('go', s)} {`, `\t// ${todo}`, `\treturn ${value}`, '}'];
    }
  })();
  return `${(language === 'java' ? lines : [...nodes, ...lines]).join('\n')}\n`;
}
