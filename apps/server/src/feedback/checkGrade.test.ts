import type { Grade } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { AiFailure } from '../ai/index.ts';
import { checkGrade } from './checkGrade.ts';
import { gradingContext } from './context.ts';
import { grade, rubric, sessionView } from './testing.ts';

const ctx = gradingContext(sessionView(), {
  rubrics: [rubric()],
  questionsById: new Map(),
  scale: { tracks: { em: { name: 'EM', levels: [{ id: 'senior_em', name: 'Senior EM', summary: 'S' }] }, ic: { name: 'IC', levels: [] } } },
});
const check = (g: Grade) => checkGrade(g, { rubric: ctx.rubric!, answered: ctx.answered }, 'claude');

function failureOf(run: () => unknown): AiFailure | undefined {
  try {
    run();
  } catch (error) {
    if (error instanceof AiFailure) return error;
    throw error;
  }
  return undefined;
}

describe('checkGrade', () => {
  it('keeps a valid grade, naming dimensions from the rubric and questions from the session', () => {
    const checked = check(grade());

    expect(checked.dimensions.map((d) => [d.id, d.name, d.score])).toEqual([
      ['structure', 'Structure (STAR)', 4],
      ['specifics', 'Specifics and metrics', 2],
    ]);
    expect(checked.questions.map((q) => [q.number, q.id, q.title])).toEqual([
      [1, 'people-underperformer', 'Managing an underperformer'],
      [2, 'people-hiring', 'Hiring fast'],
    ]);
    expect(checked.quotes).toEqual({ repaired: 0, dropped: 0 });
  });

  it('repairs a near-exact quote to the exact passage and counts it', () => {
    const g = grade();
    g.dimensions[0]!.evidence = ['i set up WEEKLY one-on-ones.'];

    const checked = check(g);

    expect(checked.dimensions[0]?.evidence).toEqual(['I set up weekly one-on-ones']);
    expect(checked.quotes.repaired).toBe(1);
  });

  it('takes evidence from any answer but highlights only from that question', () => {
    const g = grade();
    g.dimensions[0]!.evidence = ['I hired four engineers'];
    g.questions[0]!.highlights = [...g.questions[0]!.highlights, { quote: 'I hired four engineers', kind: 'strong', note: '' }];

    const checked = check(g);

    expect(checked.dimensions[0]?.evidence).toEqual(['I hired four engineers']);
    expect(checked.questions[0]?.highlights.map((h) => h.quote)).not.toContain('I hired four engineers');
    expect(checked.quotes.dropped).toBe(1);
  });

  it('never takes a quote from the interviewer', () => {
    const g = grade();
    g.questions[0]!.highlights.push({ quote: 'Tell me about an underperformer', kind: 'strong', note: '' });

    expect(check(g).questions[0]?.highlights).toHaveLength(3);
  });

  it('refuses a grade when more than half of its quotes are invented', () => {
    const g = grade();
    for (const d of g.dimensions) d.evidence = ['made up one'];
    for (const q of g.questions) q.highlights = q.highlights.map((h) => ({ ...h, quote: 'made up two' }));

    expect(failureOf(() => check(g))?.kind).toBe('invalid_output');
  });

  it('drops dimensions the rubric does not have', () => {
    const g = grade();
    g.dimensions.push({ id: 'charisma', score: 5, comment: 'x', evidence: [] });

    expect(check(g).dimensions.map((d) => d.id)).toEqual(['structure', 'specifics']);
  });

  it('refuses a grade that leaves out a rubric dimension or an answered question', () => {
    expect(failureOf(() => check(grade({ dimensions: grade().dimensions.slice(0, 1) })))?.kind).toBe('invalid_output');
    expect(failureOf(() => check(grade({ questions: grade().questions.slice(1) })))?.kind).toBe('invalid_output');
  });
});
