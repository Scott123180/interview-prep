/**
 * Whether a test's result matches its expected value (021 harness rules, moved to the server in
 * 033 so all seven languages compare alike, D-525): numbers within a 1e-9 relative tolerance,
 * booleans never equal to numbers, lists in order, objects by keys; `unordered` sorts both lists
 * by their JSON with object keys sorted.
 */
export type CompareMode = 'exact' | 'unordered';

const isObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

function same(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' && typeof b === 'number') return a === b || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (isObject(a) && isObject(b)) {
    const ka = Object.keys(a).sort();
    const kb = Object.keys(b).sort();
    return ka.length === kb.length && ka.every((k, i) => k === kb[i] && same(a[k], b[k]));
  }
  return a === b;
}

const sortedKeys = (_key: string, value: unknown) => (isObject(value) ? Object.fromEntries(Object.keys(value).sort().map((k) => [k, value[k]])) : value);
const keyOf = (v: unknown) => JSON.stringify(v, sortedKeys) ?? '';
const ordered = (list: unknown[]) => [...list].sort((x, y) => (keyOf(x) < keyOf(y) ? -1 : keyOf(x) > keyOf(y) ? 1 : 0));

export function resultMatches(actual: unknown, expected: unknown, compare: CompareMode): boolean {
  if (compare === 'unordered' && Array.isArray(actual) && Array.isArray(expected)) return same(ordered(actual), ordered(expected));
  return same(actual, expected);
}
