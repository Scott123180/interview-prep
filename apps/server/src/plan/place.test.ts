import type { PlanFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { type Entry, entriesOf } from './context.ts';
import { applyDrops, floorDrops, place, roomOf, slotOf } from './place.ts';
import { planItem, planWith, replanContext } from './testing.ts';

// Weeks start Mon Dec 21, Dec 28, Jan 4. Practice days Mon, Wed, Sat; 300 minutes a week.
const RULES = { rules: { practice_days: ['mon', 'wed', 'sat'], max_mocks_per_week: 2, foundation_floor: 25 } } satisfies Partial<PlanFile>;
const pick = (entries: readonly Entry[], ...ids: string[]) => ids.map((id) => entries.find((e) => e.item.id === id)!);
const where = (entries: readonly Entry[]) => Object.fromEntries(entries.map((e) => [e.item.id, `${e.week}:${e.item.day ?? '-'}`]));

describe('roomOf', () => {
  it('caps this week by the practice days left and counts staying items', () => {
    const plan = planWith([[planItem('d', { day: 'mon', minutes: 60, status: 'done' }), planItem('t', { day: 'sat', minutes: 60 })], []], RULES);
    const ctx = replanContext(plan, '2026-12-23');
    const [done, todo] = plan.weeks[0]!.items;
    expect(roomOf(ctx, plan, 1, [done!])).toBe(200);
    expect(roomOf(ctx, plan, 1, [done!, todo!])).toBe(140);
    expect(roomOf(ctx, plan, 2, [todo!])).toBe(240);
  });

  it('counts added time in a week’s capacity', () => {
    const plan = planWith([[], []], RULES);
    plan.weeks[1]!.extra_minutes = 120;
    expect(roomOf(replanContext(plan, '2026-12-23'), plan, 2, [])).toBe(420);
  });
});

describe('slotOf', () => {
  const plan = planWith([[], [], []], RULES);
  it('gives this week’s first practice day from today to a day already past, and keeps later or missing days', () => {
    const ctx = replanContext(plan, '2026-12-30');
    expect(slotOf(ctx, plan, planItem('a', { day: 'mon' }), 2)).toEqual({ day: 'wed' });
    expect(slotOf(ctx, plan, planItem('a', { day: 'sat' }), 2)).toEqual({ day: 'sat' });
    expect(slotOf(ctx, plan, planItem('a'), 2)).toEqual({ day: undefined });
    expect(slotOf(ctx, plan, planItem('a', { day: 'tue' }), 3)).toEqual({ day: 'wed' });
    expect(slotOf(ctx, plan, planItem('a', { day: 'mon' }), 1)).toBeNull();
  });

  it('has no slot this week once no practice day is left', () => {
    expect(slotOf(replanContext(plan, '2027-01-03'), plan, planItem('a', { day: 'mon' }), 2)).toBeNull();
  });
});

describe('place', () => {
  const plan = planWith([[planItem('x', { day: 'mon', minutes: 120 })], [planItem('y', { day: 'wed', minutes: 200 }), planItem('z', { day: 'sat', minutes: 100 })], []], RULES);
  const ctx = replanContext(plan, '2026-12-28');
  const all = entriesOf(plan);

  it('places each item in its own week (missed ones this week) or the next week with room', () => {
    const result = place(ctx, all, pick(all, 'x', 'y', 'z'), { mode: 'drop' });
    expect(where(result.entries)).toEqual({ x: '2:mon', y: '3:wed', z: '2:sat' });
    expect(result.dropped).toEqual([]);
  });

  it('drops what has no room in drop mode and leaves it in place in keep mode', () => {
    const own = (e: Entry) => Math.max(e.week, 2);
    const dropped = place(ctx, all, pick(all, 'x', 'y', 'z'), { mode: 'drop', last: own });
    expect(dropped.dropped.map((e) => e.item.id)).toEqual(['y']);
    const kept = place(ctx, all, pick(all, 'x', 'y', 'z'), { mode: 'keep', last: own });
    expect(kept.unplaced.map((e) => e.item.id)).toEqual(['y']);
    expect(where(kept.entries)).toMatchObject({ y: '2:wed' });
  });

  it('never places an item on or after its round, nor past the mock limit', () => {
    const keyed = planWith([[], [planItem('m1', { kind: 'mock', day: 'mon' }), planItem('m2', { kind: 'mock', day: 'mon' })], [planItem('r', { layer: 'northwind', round: 'Onsite', day: 'sat', minutes: 30 })]], {
      ...RULES, layers: [{ id: 'foundation', summary: 'Core.', rounds: [] }, { id: 'northwind', summary: 'Design.', rounds: [{ name: 'Onsite', date: '2027-01-10' }] }],
    });
    const c = replanContext(keyed, '2026-12-28');
    const entries = entriesOf(keyed);
    expect(where(place(c, entries, pick(entries, 'r'), { mode: 'drop', start: () => 3 }).entries).r).toBe('3:sat');
    const late = { ...keyed, layers: [keyed.layers[0]!, { ...keyed.layers[1]!, rounds: [{ name: 'Onsite', date: '2027-01-09' }] }] };
    expect(place(replanContext(late, '2026-12-28'), entriesOf(late), pick(entriesOf(late), 'r'), { mode: 'drop', start: () => 3 }).dropped).toHaveLength(1);
    const mock = { item: planItem('m3', { kind: 'mock', day: 'wed' }), week: 1, order: 99 };
    expect(where(place(c, [...entries, mock], [mock], { mode: 'drop' }).entries).m3).toBe('3:wed');
  });
});

describe('floorDrops and applyDrops', () => {
  it('drops the lowest-value placed overlay-only items until the foundation share is back to the floor', () => {
    const plan = planWith([[planItem('f', { minutes: 45 }), planItem('a', { layer: 'northwind', minutes: 120, kind: 'mock' }), planItem('b', { layer: 'northwind', minutes: 120, kind: 'review' })]], RULES);
    const ctx = replanContext(plan, '2026-12-21');
    const all = entriesOf(plan);
    const result = floorDrops(ctx, all, new Set(['a', 'b']), new Set());
    expect(result.dropped.map((e) => e.item.id)).toEqual(['b']);
    expect(floorDrops(ctx, all, new Set(['a', 'b']), new Set(['a', 'b'])).dropped).toEqual([]);
  });

  it('marks dropped items of earlier weeks skipped and removes the others', () => {
    const plan = planWith([[planItem('old')], [planItem('now')]], RULES);
    const all = entriesOf(plan);
    const kept = applyDrops(all.filter((e) => e.item.id !== 'old' && e.item.id !== 'now'), pick(all, 'old', 'now'), 2);
    expect(kept.map((e) => [e.item.id, e.item.status])).toEqual([['old', 'skipped']]);
  });
});
