import type { PicksFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { rank } from './score.ts';
import { context, item, layer, planBody } from './testing.ts';
import { pickView, shownPicks } from './view.ts';

const ctx = context({ plan: planBody(['tue', 'mon', null, 'sat'].map((day, n) => item(`i${n + 1}`, { day: day as 'tue' | 'mon' | null | 'sat', question: `q${n + 1}` }))) });
const ranked = rank(ctx);
const keys = (list: { key: string }[]) => list.map((r) => r.key);
const BASIS = '0123456789abcdef';
const file = (extra: Partial<PicksFile> = {}): PicksFile => ({
  day: '2026-12-22', not_today: [], generated_at: '2026-12-22T08:00:00.000Z', basis: BASIS, wording: 'coach',
  picks: [ranked[1]!, ranked[0]!, ranked[2]!].map((r, n) => ({ key: r.key, title: r.title, score: r.score, parts: r.parts, reasons: [`Coach ${n}.`] })), ...extra,
});

describe('shownPicks', () => {
  it('shows the saved order and reasons while the file is fresh', () => {
    const shown = shownPicks(ranked, file(), BASIS, '2026-12-22');
    expect(keys(shown.list)).toEqual([ranked[1]!.key, ranked[0]!.key, ranked[2]!.key]);
    expect(shown).toMatchObject({ wording: 'coach', failure: null, generatedAt: '2026-12-22T08:00:00.000Z', setAside: 0 });
    expect(shown.list[0]!.reasons).toEqual(['Coach 0.']);
  });

  it('shows the ranking with template reasons, pending, when the day or basis moved on', () => {
    for (const shown of [shownPicks(ranked, file({ day: '2026-12-21' }), BASIS, '2026-12-22'), shownPicks(ranked, file(), 'ffffffffffffffff', '2026-12-22'), shownPicks(ranked, null, BASIS, '2026-12-22')]) {
      expect(keys(shown.list)).toEqual(keys(ranked.slice(0, 3)));
      expect(shown).toMatchObject({ wording: 'pending', generatedAt: null });
      expect(shown.list[0]!.reasons).toEqual(ranked[0]!.reasons);
    }
  });

  it('leaves out today’s set-aside keys and fills up from the ranking', () => {
    const shown = shownPicks(ranked, file({ not_today: [ranked[1]!.key] }), BASIS, '2026-12-22');
    expect(keys(shown.list)).toEqual([ranked[0]!.key, ranked[2]!.key, ranked[3]!.key]);
    expect(shown.list[2]!.reasons).toEqual(ranked[3]!.reasons);
    expect(shown.setAside).toBe(1);
    expect(shownPicks(ranked, file({ day: '2026-12-21', not_today: [ranked[0]!.key] }), BASIS, '2026-12-22').setAside).toBe(0);
  });

  it('keeps the failure of a template wording', () => {
    expect(shownPicks(ranked, file({ wording: 'template', failure: 'Not signed in.' }), BASIS, '2026-12-22')).toMatchObject({ wording: 'template', failure: 'Not signed in.' });
  });

  it('has nothing to word without candidates', () => {
    expect(shownPicks([], null, BASIS, '2026-12-22')).toMatchObject({ list: [], wording: 'template' });
  });
});

describe('pickView', () => {
  it('names the role, what else it counts toward, the facts and that it is from the plan', () => {
    const roleCtx = context({ plan: planBody([item('i1', { layer: 'kestrel', also: ['foundation'], kind: 'mock', minutes: 45 })], { layers: [layer('foundation'), layer('kestrel')] }) });
    expect(pickView(rank(roleCtx)[0]!, roleCtx)).toMatchObject({ forRole: { slug: 'kestrel', name: 'Kestrel Health' }, counts: ['Foundation'], facts: 'Mock · 45 min', fromPlan: true });
  });

  it('offers Solve on your own for a coding drill, not for a coding mock or other drills (036, FR-045)', () => {
    const drill = context({ plan: planBody([item('i1', { kind: 'drill', category: 'coding' })]) });
    expect(pickView(rank(drill)[0]!, drill).solo).toBe('/practice?tab=solve');
    const mock = context({ plan: planBody([item('i1', { kind: 'mock', category: 'coding' })]) });
    expect(pickView(rank(mock)[0]!, mock).solo).toBeUndefined();
    const behavioral = context({ plan: planBody([item('i1', { kind: 'drill', category: 'behavioral' })]) });
    expect(pickView(rank(behavioral)[0]!, behavioral).solo).toBeUndefined();
  });
});
