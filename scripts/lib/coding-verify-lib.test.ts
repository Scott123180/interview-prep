import { describe, expect, it } from 'vitest';
import { exitCode, parseVerifyArgs, type ProblemVerdict, runPool, summaryLine, verdictLine } from './coding-verify-lib.ts';

describe('parseVerifyArgs (034 US5)', () => {
  it('checks every problem in every language with six runs at a time by default', () => {
    expect(parseVerifyArgs([])).toEqual({ only: [], languages: ['python', 'typescript', 'javascript', 'java', 'cpp', 'go', 'ruby'], concurrency: 6 });
  });

  it('reads --only, --languages and --concurrency, with comma lists', () => {
    expect(parseVerifyArgs(['--only', 'coding-a,coding-b', '--languages=go,ruby', '--concurrency', '3'])).toEqual({ only: ['coding-a', 'coding-b'], languages: ['go', 'ruby'], concurrency: 3 });
  });

  it('refuses an unknown language, option or a bad concurrency, naming the problem', () => {
    expect(() => parseVerifyArgs(['--languages', 'cobol'])).toThrow(/Unknown language "cobol".*python/);
    expect(() => parseVerifyArgs(['--fast'])).toThrow(/Unknown option "--fast"/);
    expect(() => parseVerifyArgs(['--concurrency', '0'])).toThrow(/--concurrency must be a whole number from 1 to 24/);
    expect(() => parseVerifyArgs(['--only'])).toThrow(/--only needs a value/);
  });
});

const pass: ProblemVerdict = { id: 'coding-a', reference: { passed: 8, total: 8, problem: null }, starters: { python: null, go: null } };

describe('verdictLine and summaryLine', () => {
  it('prints one PASS line with the reference count and the starters checked', () => {
    expect(verdictLine(pass)).toBe('PASS  coding-a  reference 8/8 · starters 2/2');
  });

  it('prints FAIL with every problem found', () => {
    const fail: ProblemVerdict = { id: 'coding-b', reference: { passed: 5, total: 8, problem: 'hidden "empty": expected [] got [1]' }, starters: { python: null, java: 'compile error: missing ;' } };
    expect(verdictLine(fail)).toBe('FAIL  coding-b  reference 5/8 · starters 1/2\n      reference: hidden "empty": expected [] got [1]\n      java starter: compile error: missing ;');
  });

  it('skips the reference part when the reference was not run (a --languages list without python)', () => {
    expect(verdictLine({ id: 'coding-c', reference: null, starters: { go: null } })).toBe('PASS  coding-c  starters 1/1');
  });

  it('sums up the run and sets the exit code', () => {
    const fail: ProblemVerdict = { ...pass, id: 'coding-b', starters: { go: 'timeout' } };
    expect(summaryLine([pass, fail], 12_345)).toBe('1 of 2 problems passed (1 failed) in 12.3 s.');
    expect(exitCode([pass])).toBe(0);
    expect(exitCode([pass, fail])).toBe(1);
    expect(exitCode([])).toBe(1);
  });
});

describe('runPool', () => {
  it('runs every item with at most the limit in flight and keeps the input order', async () => {
    let running = 0;
    let peak = 0;
    const out = await runPool([5, 1, 4, 2, 3], 2, async (n) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, n));
      running -= 1;
      return n * 10;
    });
    expect(out).toEqual([50, 10, 40, 20, 30]);
    expect(peak).toBe(2);
  });

  it('handles an empty list and a limit above the list size', async () => {
    expect(await runPool([], 4, async (n: number) => n)).toEqual([]);
    expect(await runPool([1, 2], 9, async (n) => n + 1)).toEqual([2, 3]);
  });
});
