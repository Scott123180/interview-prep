import type { Language } from './codingLanguages.ts';

/**
 * The language-neutral signature of a coding problem (033, research R4, D-524):
 * `name(p: T, …) -> R` with `int`, `long`, `double`, `bool`, `string`, `T[]` and `map<string, T>`.
 * Every language's signature and starter code, and the typed languages' call glue, come from it.
 */

export const SCALAR_TYPES = ['int', 'long', 'double', 'bool', 'string'] as const;
export type ScalarKind = (typeof SCALAR_TYPES)[number];
export type TypeRef = { kind: ScalarKind } | { kind: 'list'; of: TypeRef } | { kind: 'map'; of: TypeRef };
export interface Param {
  name: string;
  type: TypeRef;
}
export interface Signature {
  name: string;
  params: Param[];
  returns: TypeRef;
}

const ALLOWED = 'Use int, long, double, bool, string, T[] or map<string, T>.';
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

/** Reads `int[][]`, `map<string, string[]>`…; returns the type, or a message naming the allowed types. */
export function parseType(text: string): TypeRef | string {
  const t = text.trim();
  if (t.endsWith('[]')) {
    const of = parseType(t.slice(0, -2));
    return typeof of === 'string' ? of : { kind: 'list', of };
  }
  const map = /^map\s*<(.*)>$/.exec(t);
  if (map) {
    const comma = map[1]!.indexOf(',');
    if (comma < 0 || map[1]!.slice(0, comma).trim() !== 'string') return `"${t}": map keys are strings: map<string, T>.`;
    const of = parseType(map[1]!.slice(comma + 1));
    return typeof of === 'string' ? of : { kind: 'map', of };
  }
  return (SCALAR_TYPES as readonly string[]).includes(t) ? { kind: t as ScalarKind } : `Unknown type "${t}". ${ALLOWED}`;
}

export function typeText(t: TypeRef): string {
  if (t.kind === 'list') return `${typeText(t.of)}[]`;
  if (t.kind === 'map') return `map<string, ${typeText(t.of)}>`;
  return t.kind;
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

/** Null when the value fits the type, else where and why it does not (`[0][1]: expected int, got 2.5`). */
export function checkValue(value: unknown, type: TypeRef, at = ''): string | null {
  const fail = (message: string) => (at ? `${at}: ${message}` : message);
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

/** The type as the language writes it: `int[][]` is `vector<vector<int>>` in C++, `[][]int` in Go. */
export function typeName(language: Language, t: TypeRef): string {
  const names = NAMES[language];
  if (t.kind === 'list') return names.list(typeName(language, t.of));
  if (t.kind === 'map') {
    if (language === 'java') return `Map<String, ${t.of.kind === 'list' || t.of.kind === 'map' ? typeName('java', t.of) : JAVA_BOXED[t.of.kind]}>`;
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
  const base = inner.kind === 'map' ? 'HashMap' : typeName('java', inner);
  return `new ${base}[0]${'[]'.repeat(depth - 1)}`;
}

/** The value a starter returns, so it compiles and runs before any code is written. */
export function defaultValue(language: Language, t: TypeRef): string {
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

/** Starter code for one language: the function (or Solution method), the comment and a default return. */
export function starterCode(language: Language, s: Signature, todo: string): string {
  const value = defaultValue(language, s.returns);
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
        return ['import java.util.*;', '', 'class Solution {', `    ${languageSignature('java', s)} {`, `        // ${todo}`, `        return ${value};`, '    }', '}'];
      case 'cpp':
        return ['class Solution {', 'public:', `    ${languageSignature('cpp', s)} {`, `        // ${todo}`, `        return ${value};`, '    }', '};'];
      case 'go':
        return [`${languageSignature('go', s)} {`, `\t// ${todo}`, `\treturn ${value}`, '}'];
    }
  })();
  return `${lines.join('\n')}\n`;
}
