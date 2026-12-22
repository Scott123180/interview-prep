import { describe, expect, it } from 'vitest';
import { applyPatch, matchesPatch, placeItems, positionsOf } from './patches.ts';
import { PLAN, planItem, planWith } from './testing.ts';

const plan = planWith([[planItem('i1', { day: 'mon' }), planItem('i2')], [planItem('i3')]]);

describe('item positions', () => {
  it('gives each item’s week and day', () => {
    expect(positionsOf(plan, ['i2', 'i3'])).toEqual([{ id: 'i2', week: 1, day: null }, { id: 'i3', week: 2, day: null }]);
  });

  it('moves items to another week, appended at its end, and sets their day', () => {
    const moved = placeItems(plan, [{ id: 'i1', week: 2, day: 'sat' }]);
    expect(moved.weeks.map((w) => w.items.map((i) => `${i.id}:${i.day ?? '-'}`))).toEqual([['i2:-'], ['i3:-', 'i1:sat']]);
  });

  it('only changes the day when the week stays', () => {
    const moved = placeItems(plan, [{ id: 'i1', week: 1, day: null }]);
    expect(moved.weeks[0]!.items.map((i) => i.id)).toEqual(['i1', 'i2']);
    expect(moved.weeks[0]!.items[0]!.day).toBeUndefined();
  });
});

describe('matchesPatch', () => {
  it('holds when the build stamp, the rules and the item positions are as the patch says', () => {
    expect(matchesPatch(plan, { generated: plan.generated, rules: plan.rules, items: [{ id: 'i1', week: 1, day: 'mon' }] })).toBe(true);
    expect(matchesPatch(plan, { generated: '2026-12-22T00:00:00.000Z' })).toBe(false);
    expect(matchesPatch(plan, { rules: { ...plan.rules, max_mocks_per_week: 1 } })).toBe(false);
    expect(matchesPatch(plan, { items: [{ id: 'i1', week: 2, day: 'mon' }] })).toBe(false);
    expect(matchesPatch(null, { generated: plan.generated })).toBe(false);
  });
});

describe('applyPatch', () => {
  it('replaces the whole plan, or removes it', () => {
    expect(applyPatch(plan, { plan: PLAN })).toBe(PLAN);
    expect(applyPatch(plan, { plan: null })).toBeNull();
  });

  it('sets rules and item positions', () => {
    const rules = { ...plan.rules, practice_days: ['sun' as const] };
    const next = applyPatch(plan, { rules, items: [{ id: 'i3', week: 1, day: 'sun' }] });
    expect(next?.rules).toEqual(rules);
    expect(next?.weeks[0]!.items.map((i) => i.id)).toEqual(['i1', 'i2', 'i3']);
  });
});
