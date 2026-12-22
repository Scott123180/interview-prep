import { describe, expect, it } from 'vitest';
import { findQuote } from './quotes.ts';

const ANSWER = 'I owned the “on-call” rotation — and one engineer was   missing pages. Things got a lot better.';

describe('findQuote', () => {
  it('finds an exact passage', () => {
    expect(findQuote(ANSWER, 'one engineer was   missing pages')).toBe('one engineer was   missing pages');
  });

  it('repairs differences in case, spacing, quote marks and dashes to the exact passage', () => {
    expect(findQuote(ANSWER, 'i owned the "on-call" rotation - and one engineer was missing pages')).toBe('I owned the “on-call” rotation — and one engineer was   missing pages');
  });

  it('ignores surrounding quote marks, ellipses and trailing punctuation the grader added', () => {
    expect(findQuote(ANSWER, '"…things got a lot better..."')).toBe('Things got a lot better');
    expect(findQuote(ANSWER, 'rotation!')).toBe('rotation');
  });

  it('finds nothing for a passage the candidate did not write', () => {
    expect(findQuote(ANSWER, 'I promoted the engineer')).toBeUndefined();
    expect(findQuote(ANSWER, '...')).toBeUndefined();
  });
});
