import { EMPTY_DIAGRAM } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createDesignState } from './design.ts';

const MIN = 60_000;
const state = () => createDesignState({ length: { kind: 'minutes', minutes: 45 } });

describe('the live design state', () => {
  it('starts in Requirements at zero with an empty diagram and no notes', () => {
    const s = state();
    expect(s.frontMatter()).toEqual({ phase: 'requirements', timeline: [{ phase: 'requirements', at_ms: 0 }], diagram: EMPTY_DIAGRAM, snapshots: [] });
    expect(s.view(0)).toMatchObject({ phase: 'requirements', suggested: null, diagram: EMPTY_DIAGRAM, notes: '' });
  });

  it('records a phase change at the elapsed time and clears the suggestion; the same phase changes nothing', () => {
    const s = state();
    s.suggestNext();
    expect(s.setPhase('estimates', 4 * MIN)).toBe(true);
    expect(s.setPhase('estimates', 5 * MIN)).toBe(false);
    expect(s.frontMatter().timeline).toEqual([{ phase: 'requirements', at_ms: 0 }, { phase: 'estimates', at_ms: 4 * MIN }]);
    expect(s.view(6 * MIN)).toMatchObject({ phase: 'estimates', suggested: null });
    expect(s.view(6 * MIN).phases[1]).toMatchObject({ state: 'current', usedMs: 2 * MIN });
  });

  it('suggests the next phase, and nothing after Wrap-up', () => {
    const s = state();
    s.suggestNext();
    expect(s.view(0).suggested).toBe('estimates');
    s.setPhase('wrap-up', MIN);
    s.suggestNext();
    expect(s.view(MIN).suggested).toBeNull();
  });

  it('sends the empty diagram once, never empty notes, then only what changed', () => {
    const s = state();
    expect(s.board(false)).toEqual({ diagram: EMPTY_DIAGRAM });
    s.markSent(s.board(false));
    expect(s.board(false)).toEqual({});
    s.save({ diagram: 'Components: Client', notes: '- 100M/day' });
    expect(s.board(false)).toEqual({ diagram: 'Components: Client', notes: '- 100M/day' });
    s.markSent(s.board(false));
    s.save({ notes: '- 100M/day\n- p99 < 50 ms' });
    expect(s.board(false)).toEqual({ notes: '- 100M/day\n- p99 < 50 ms' });
  });

  it('gives the whole board on demand, whatever was sent', () => {
    const s = state();
    s.save({ diagram: 'Components: Client', notes: 'n' });
    s.markSent(s.board(false));
    expect(s.board(true)).toEqual({ diagram: 'Components: Client', notes: 'n' });
  });

  it('snapshots the diagram at an answer only when its text changed', () => {
    const s = state();
    s.snapshot(1);
    s.save({ diagram: 'Components: A' });
    s.snapshot(2);
    s.snapshot(3);
    s.save({ diagram: 'Components: A; B' });
    s.snapshot(4);
    expect(s.frontMatter().snapshots).toEqual([{ answer: 2, diagram: 'Components: A' }, { answer: 4, diagram: 'Components: A; B' }]);
    expect(s.frontMatter().diagram).toBe('Components: A; B');
  });

  it('reports the current phase and its timing for the interviewer', () => {
    const s = state();
    s.setPhase('high-level', 3 * MIN);
    expect(s.status(14 * MIN)).toEqual({ phase: 'high-level', usedMs: 11 * MIN, budgetMs: 10 * MIN, over: true, skipped: ['estimates', 'api', 'data-model'] });
  });
});
