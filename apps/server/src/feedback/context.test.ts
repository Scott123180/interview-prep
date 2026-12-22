import type { Scale } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { gradingContext } from './context.ts';
import { ANSWER_1, ANSWER_1B, rubric, sessionView } from './testing.ts';

const scale: Scale = {
  tracks: {
    em: { name: 'Engineering manager', levels: [{ id: 'senior_em', name: 'Senior EM', summary: 'Several teams.' }] },
    ic: { name: 'Individual contributor', levels: [{ id: 'staff', name: 'Staff', summary: 'Direction.' }] },
  },
};
const questionsById = new Map([['people-underperformer', { signals: ['Diagnosed first'], rubric: undefined }]]);
const content = { rubrics: [rubric(), rubric({ id: 'general', name: 'General', categories: ['open-ended'], tracks: undefined })], questionsById, scale };

describe('gradingContext', () => {
  it('keeps only answered questions, with their transcript entries, answers and signals', () => {
    const ctx = gradingContext(sessionView(), content);

    expect(ctx.answered.map((q) => [q.number, q.id, q.title])).toEqual([
      [1, 'people-underperformer', 'Managing an underperformer'],
      [2, 'people-hiring', 'Hiring fast'],
    ]);
    expect(ctx.answered[0]?.answers).toEqual([ANSWER_1, ANSWER_1B]);
    expect(ctx.answered[0]?.entries).toHaveLength(4);
    expect(ctx.answered[0]?.signals).toEqual(['Diagnosed first']);
    expect(ctx.answered[1]?.signals).toEqual([]);
    expect(ctx.blocked).toBeNull();
  });

  it("finds the level with its track and the type's rubric", () => {
    const ctx = gradingContext(sessionView(), content);

    expect(ctx.level).toEqual({ id: 'senior_em', name: 'Senior EM', summary: 'Several teams.', track: 'em' });
    expect(ctx.rubric?.id).toBe('behavioral-em');
  });

  it('is blocked while the interview is still running', () => {
    expect(gradingContext(sessionView({ status: 'active' }), content).blocked?.code).toBe('session_active');
  });

  it('is blocked when no question was answered', () => {
    const view = sessionView({ transcript: [{ speaker: 'interviewer', kind: 'question', question: 1, text: 'Q?' }] });

    expect(gradingContext(view, content).blocked).toEqual({ code: 'nothing_to_grade', message: 'Nothing to grade: no question was answered in this session.' });
  });

  it('is blocked when no rubric fits', () => {
    const ctx = gradingContext(sessionView(), { ...content, rubrics: [] });

    expect(ctx.blocked?.code).toBe('no_rubric');
    expect(ctx.blocked?.message).toContain('Behavioral');
  });

  it('accepts an interrupted session', () => {
    expect(gradingContext(sessionView({ status: 'interrupted' }), content).blocked).toBeNull();
  });
});
