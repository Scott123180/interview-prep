import type { PlanFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { mergeRebuild, remainingOf } from './rebuild.ts';
import { planItem, planWith, replanContext } from './testing.ts';

// Tue Dec 29, week 2 of 3. Practice Mon, Wed, Sat; 3 h a week.
const RULES = { weekly_minutes: 180, rules: { practice_days: ['mon', 'wed', 'sat'], max_mocks_per_week: 3, foundation_floor: 25 } } satisfies Partial<PlanFile>;
const PLAN = planWith(
  [
    [planItem('i1', { day: 'mon' }), planItem('i2', { day: 'wed', status: 'done' })],
    [planItem('i3', { day: 'mon', status: 'done' }), planItem('i4', { day: 'wed' })],
    [planItem('i9', { day: 'mon' })],
  ],
  RULES,
);
const ctx = replanContext(PLAN, '2026-12-29');
const SETTING = { provider: 'fake' as const, model: 'm', effort: 'high' as const };

describe('remainingOf', () => {
  it('numbers the weeks from this one and gives this week only the time its practice days leave', () => {
    expect(remainingOf(ctx)).toEqual({ now: 2, count: 2, start: '2026-12-28', capacities: [120, 180] });
  });
});

describe('mergeRebuild', () => {
  it('marks past missed items skipped, keeps done items, numbers new items after the highest id and moves past days', () => {
    const plan = mergeRebuild(ctx, [
      { theme: 'Fresh', items: [planItem('i1', { title: 'Fresh drill', day: 'mon' })] },
      { theme: 'Depth', items: [planItem('i2', { title: 'Depth drill', day: 'sat' })] },
    ], { note: 'New note.', setting: SETTING });
    expect(plan.weeks.map((w) => w.items.map((i) => [i.id, i.title, i.day ?? null, i.status ?? 'todo']))).toEqual([
      [['i1', 'Item i1', 'mon', 'skipped'], ['i2', 'Item i2', 'wed', 'done']],
      [['i3', 'Item i3', 'mon', 'done'], ['i10', 'Fresh drill', 'wed', 'todo']],
      [['i11', 'Depth drill', 'sat', 'todo']],
    ]);
    expect(plan.weeks.map((w) => w.theme)).toEqual(['Week 1', 'Fresh', 'Depth']);
    expect(plan).toMatchObject({ note: 'New note.', generated_with: SETTING, layers: PLAN.layers, readiness: PLAN.readiness, start: PLAN.start });
  });
});
