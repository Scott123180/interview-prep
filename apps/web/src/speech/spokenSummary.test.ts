import { describe, expect, it } from 'vitest';
import { report } from '../feedback/fixtures.ts';
import { spokenSummary } from './spokenSummary.ts';

describe('spokenSummary', () => {
  it('reads the signal, the summary, the strongest and weakest dimension and the first next step', () => {
    expect(spokenSummary(report())).toEqual([
      'Your feedback for this session.',
      'Hiring signal: Lean hire at Senior EM.',
      'Clear stories and good ownership.',
      'Answers end before the outcome.',
      'Strongest: Structure (STAR), 4 out of 5.',
      'To work on: Specifics and metrics, 2 out of 5.',
      'First next step: Close every story with a number.',
    ]);
  });

  it('takes the first in rubric order on ties and says one line for a single dimension', () => {
    const tied = report({ dimensions: [
      { id: 'a', name: 'A', score: 3, comment: '', evidence: [] },
      { id: 'b', name: 'B', score: 3, comment: '', evidence: [] },
      { id: 'c', name: 'C', score: 1, comment: '', evidence: [] },
    ] });
    expect(spokenSummary(tied)).toContain('Strongest: A, 3 out of 5.');
    expect(spokenSummary(tied)).toContain('To work on: C, 1 out of 5.');
    const single = spokenSummary(report({ dimensions: [{ id: 'a', name: 'A', score: 4, comment: '', evidence: [] }] }));
    expect(single.filter((s) => s.startsWith('Strongest') || s.startsWith('To work on') || s.startsWith('Rubric'))).toEqual(['Rubric: A, 4 out of 5.']);
  });

  it('is the same every time and does not double a final full stop', () => {
    const steps = report({ nextSteps: ['Lead with the result', 'Use numbers.'] });
    expect(spokenSummary(steps)).toEqual(spokenSummary(steps));
    expect(spokenSummary(steps).at(-1)).toBe('First next step: Lead with the result.');
  });
});
