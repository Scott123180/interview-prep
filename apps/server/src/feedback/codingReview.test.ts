import type { CodingView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createPromptLoader } from '../ai/index.ts';
import { capIndependence, checkCoding, codingRequest, independenceCap } from './codingReview.ts';

const MIN = 60_000;
const run = { mode: 'submit' as const, language: 'python' as const, status: 'completed' as const, message: null, passed: 1, total: 2, hidden: { passed: 3, total: 4 }, output: '', durationMs: 30, atMs: 30 * MIN, auto: true, tests: [{ name: 'Example 2', input: '[], 5', expected: '[]', actual: 'None', passed: false, stdout: '', error: null, ms: 1 }] };
const coding: CodingView = {
  problem: { id: 'p', title: 'Two payments', statement: 'Find them.', function: 'f', signature: null, languages: { python: { signature: 's', starter: 'def f():\n    pass\n' }, typescript: { signature: 's', starter: 'x' } }, examples: [], constraints: [], hintCount: 3 },
  language: 'python', code: { python: 'def f(p, r):\n    seen = {}\n    return []\n' }, phase: 'test',
  phases: [{ id: 'clarify', name: 'Clarify', budgetMs: 5 * MIN, usedMs: 4 * MIN, state: 'done' }, { id: 'wrap-up', name: 'Wrap-up', budgetMs: 5 * MIN, usedMs: 0, state: 'upcoming' }],
  suggested: null, hints: [{ rung: 1, atMs: 90_000, text: 'Use a map.', source: 'prepared' }, { rung: 2, atMs: 120_000, text: 'Store indices.', source: 'prepared' }],
  nudges: [600_000], lastRun: null, final: run, running: false, silenceMs: 60_000,
};

describe('the coding review (021)', () => {
  it('sends the grader the final code with line numbers, results with hidden counts, hints, the cap and phases', async () => {
    const text = await codingRequest(createPromptLoader(), coding);
    expect(text).toContain('# Coding round');
    expect(text).toContain('2 |     seen = {}');
    expect(text).toContain('hidden tests: 3 of 4 passed');
    expect(text).toContain('- Hint 2 at 2:00: Store indices.');
    expect(text).toContain('no higher\nthan 3');
    expect(text).toContain('- Clarify: 4:00 used of 5:00 (done), id clarify');
    expect(text).toContain('nudged the candidate after a silence once, at 10:00.');
    expect(await codingRequest(createPromptLoader(), undefined)).toBe('');
  });

  it('keeps comments on real lines in order, the tests, hints and cap', () => {
    const report = checkCoding(coding, { codeComments: [{ line: 3, comment: 'Returns nothing useful.' }, { line: 1, comment: ' Good name. ' }, { line: 40, comment: 'Gone.' }, { line: 2, comment: ' ' }], complexity: 'O(n) time, stated correctly.', phases: [{ id: 'clarify', comment: 'Quick.' }] });
    expect(report.comments).toEqual([{ line: 1, comment: 'Good name.' }, { line: 3, comment: 'Returns nothing useful.' }]);
    expect(report).toMatchObject({ language: 'python', tests: { passed: 1, total: 2, hidden: { passed: 3, total: 4 } }, cap: 3, complexity: 'O(n) time, stated correctly.', hints: [{ rung: 1, at: 90 }, { rung: 2, at: 120 }] });
    expect(report.phases[0]).toMatchObject({ id: 'clarify', reached: true, comment: 'Quick.' });
  });

  it('caps independence at 5 minus the hints, never below 1 (D-347)', () => {
    expect([0, 1, 4, 6].map(independenceCap)).toEqual([5, 4, 1, 1]);
    expect(capIndependence([{ id: 'independence', score: 5 }, { id: 'approach', score: 5 }], 2)).toEqual([{ id: 'independence', score: 3 }, { id: 'approach', score: 5 }]);
  });
});
