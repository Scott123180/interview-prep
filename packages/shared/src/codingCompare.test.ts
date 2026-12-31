import { describe, expect, it } from 'vitest';
import { resultMatches } from './codingCompare.ts';

describe('resultMatches', () => {
  it('compares numbers with a small relative tolerance', () => {
    expect(resultMatches(0.1 + 0.2, 0.3, 'exact')).toBe(true);
    expect(resultMatches(3, 3.0, 'exact')).toBe(true);
    expect(resultMatches(3, 3.001, 'exact')).toBe(false);
  });

  it('never treats booleans as numbers', () => {
    expect(resultMatches(true, 1, 'exact')).toBe(false);
    expect(resultMatches(false, false, 'exact')).toBe(true);
  });

  it('compares nested lists in order and maps by keys', () => {
    expect(resultMatches([[1, 6], [8, 10]], [[1, 6], [8, 10]], 'exact')).toBe(true);
    expect(resultMatches([[8, 10], [1, 6]], [[1, 6], [8, 10]], 'exact')).toBe(false);
    expect(resultMatches({ b: [1], a: 'x' }, { a: 'x', b: [1] }, 'exact')).toBe(true);
    expect(resultMatches({ a: 'x' }, { a: 'x', b: 1 }, 'exact')).toBe(false);
    expect(resultMatches(null, [], 'exact')).toBe(false);
  });

  it('compares lists in any order when asked, objects with keys in any order alike', () => {
    expect(resultMatches([3, 0], [0, 3], 'unordered')).toBe(true);
    expect(resultMatches([{ b: 1, a: 2 }, { a: 1, b: 2 }], [{ a: 1, b: 2 }, { a: 2, b: 1 }], 'unordered')).toBe(true);
    expect(resultMatches([1, 1, 2], [1, 2, 2], 'unordered')).toBe(false);
  });
});
