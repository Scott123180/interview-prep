import { describe, expect, it } from 'vitest';
import { BUDGET_MS, budgetVerdict, countPlaywrightSkipped, countVitestSkipped, formatDuration } from './test-all-lib.ts';

describe('countVitestSkipped', () => {
  it('counts pending and todo tests from the Vitest JSON report', () => {
    expect(countVitestSkipped({ numPendingTests: 2, numTodoTests: 1, numTotalTests: 9 })).toBe(3);
  });

  it('treats a report with nothing skipped as zero', () => {
    expect(countVitestSkipped({ numPendingTests: 0, numTodoTests: 0, numTotalTests: 9 })).toBe(0);
  });
});

describe('countPlaywrightSkipped', () => {
  it('reads stats.skipped from the Playwright JSON report', () => {
    expect(countPlaywrightSkipped({ stats: { expected: 4, skipped: 1, unexpected: 0, flaky: 0 } })).toBe(1);
  });
});

describe('budgetVerdict', () => {
  it('passes just under the 300 s budget', () => {
    expect(BUDGET_MS).toBe(300_000);
    expect(budgetVerdict(299_999).ok).toBe(true);
  });

  it('fails at exactly the budget and says so', () => {
    const verdict = budgetVerdict(300_000);

    expect(verdict.ok).toBe(false);
    expect(verdict.message).toMatch(/budget/i);
  });
});

describe('formatDuration', () => {
  it('formats milliseconds as seconds with one decimal', () => {
    expect(formatDuration(12_345)).toBe('12.3 s');
  });
});
