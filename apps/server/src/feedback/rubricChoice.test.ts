import type { Rubric } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { chooseRubric } from './rubricChoice.ts';

const rubric = (id: string, categories: string[], tracks?: ('em' | 'ic')[]): Rubric => ({
  id,
  name: id,
  categories,
  ...(tracks ? { tracks } : {}),
  dimensions: [{ id: 'd', name: 'D', description: 'D', signals: [] }],
  origin: 'built-in',
  path: `rubrics/${id}.yaml`,
  file: `/x/rubrics/${id}.yaml`,
});

const all = [
  rubric('behavioral-em', ['behavioral'], ['em']),
  rubric('behavioral-ic', ['behavioral'], ['ic']),
  rubric('people-management', ['people-management'], ['em']),
  rubric('leadership-strategy', ['people-management']),
  rubric('general', ['open-ended', 'system-design', 'coding']),
];

const ids = (query: Parameters<typeof chooseRubric>[1]) => chooseRubric(all, query)?.id;

describe('chooseRubric', () => {
  it('never chooses the small-talk rubric, even when a question names it (028)', () => {
    const smallTalk = rubric('small-talk', ['behavioral', 'people-management', 'open-ended']);

    expect(chooseRubric([smallTalk, ...all], { type: 'open-ended', track: 'em', questionRubrics: ['small-talk'] })?.id).toBe('general');
    expect(chooseRubric([smallTalk], { type: 'behavioral', track: 'em', questionRubrics: [] })).toBeUndefined();
  });

  it('uses the rubric most answered questions name', () => {
    expect(ids({ type: 'behavioral', track: 'em', questionRubrics: ['leadership-strategy', undefined, 'leadership-strategy', 'general'] })).toBe('leadership-strategy');
  });

  it('breaks a tie between named rubrics by the earliest question', () => {
    expect(ids({ type: 'behavioral', track: 'em', questionRubrics: ['general', 'leadership-strategy'] })).toBe('general');
  });

  it('ignores a named rubric that does not exist', () => {
    expect(ids({ type: 'behavioral', track: 'ic', questionRubrics: ['gone'] })).toBe('behavioral-ic');
  });

  it("picks the type's rubric for the level's track", () => {
    expect(ids({ type: 'behavioral', track: 'em', questionRubrics: [] })).toBe('behavioral-em');
    expect(ids({ type: 'behavioral', track: 'ic', questionRubrics: [] })).toBe('behavioral-ic');
  });

  it('prefers the rubric whose id is the type when several serve it', () => {
    expect(ids({ type: 'people-management', track: 'em', questionRubrics: [] })).toBe('people-management');
  });

  it('accepts a rubric with no tracks for any track', () => {
    expect(ids({ type: 'people-management', track: 'ic', questionRubrics: [] })).toBe('leadership-strategy');
  });

  it('falls back to the general rubric', () => {
    expect(ids({ type: 'open-ended', track: undefined, questionRubrics: [] })).toBe('general');
    expect(ids({ type: 'unknown-type', track: 'em', questionRubrics: [] })).toBe('general');
  });

  it('finds nothing when no rubric fits and there is no general rubric', () => {
    expect(chooseRubric(all.slice(0, 2), { type: 'open-ended', track: 'em', questionRubrics: [] })).toBeUndefined();
  });
});
