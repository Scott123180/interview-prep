import type { PlanFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { entriesOf } from './context.ts';
import { planItem, planWith, replanContext } from './testing.ts';
import { byPriority, deadlineOf, mustDoIds, nearestRound, valueOf } from './value.ts';

// Week 1 is Dec 21-27, week 2 Dec 28-Jan 3, week 3 Jan 4-10. Today is Tue Dec 22.
const TODAY = '2026-12-22';
const layers = (northwind: string, kestrel?: string): Pick<PlanFile, 'layers'> => ({
  layers: [
    { id: 'foundation', summary: 'Core.', rounds: [] },
    { id: 'northwind', summary: 'Design.', rounds: [{ name: 'Onsite', date: northwind }] },
    ...(kestrel ? [{ id: 'kestrel', summary: 'Pitch.', rounds: [{ name: 'Screen', date: kestrel }] }] : []),
  ],
});
const entry = (plan: PlanFile, id: string) => entriesOf(plan).find((e) => e.item.id === id)!;

describe('deadlineOf', () => {
  it('is the keyed round’s date, the next round for unkeyed overlay items first due before it, else none', () => {
    const plan = planWith([[planItem('i1', { layer: 'northwind', round: 'Onsite' }), planItem('i2', { layer: 'northwind', day: 'mon' }), planItem('i3')], [planItem('i4', { layer: 'northwind', day: 'sat' })]], layers('2026-12-30'));
    const ctx = replanContext(plan, TODAY);
    expect(deadlineOf(ctx, entry(plan, 'i1'))).toBe('2026-12-30');
    expect(deadlineOf(ctx, entry(plan, 'i2'))).toBe('2026-12-30');
    expect(deadlineOf(ctx, entry(plan, 'i3'))).toBeNull();
    expect(deadlineOf(ctx, entry(plan, 'i4'))).toBeNull();
  });
});

describe('valueOf', () => {
  it('adds kind, round (by the item’s deadline), readiness and shared parts', () => {
    const plan = planWith([[
      planItem('i1', { kind: 'mock', layer: 'northwind', also: ['foundation'], category: 'system-design' }),
      planItem('i2', { kind: 'research-later' }),
      planItem('i3', { kind: 'review', category: 'coding' }),
    ]], layers('2027-01-01'));
    const ctx = replanContext(plan, TODAY, { readiness: [{ layer: 'northwind', round: 'Onsite', category: 'system-design', label: 'needs-work' }, { layer: 'foundation', round: null, category: 'coding', label: 'on-track' }] });
    expect(valueOf(ctx, entry(plan, 'i1'))).toEqual({ total: 9, parts: { kind: 3, round: 3, readiness: 2, shared: 1 } });
    expect(valueOf(ctx, entry(plan, 'i2')).total).toBe(0);
    expect(valueOf(ctx, entry(plan, 'i3'))).toEqual({ total: 0, parts: { kind: 1, round: 0, readiness: -1, shared: 0 } });
  });

  it('gives +1 for a round within 28 days and the weakest label of several targets', () => {
    const plan = planWith([[planItem('i1', { layer: 'northwind', category: 'behavioral' })]], layers('2027-01-14'));
    const ctx = replanContext(plan, TODAY, { readiness: [{ layer: 'northwind', round: null, category: 'behavioral', label: 'on-track' }, { layer: 'northwind', round: 'Onsite', category: 'behavioral', label: 'almost' }] });
    expect(valueOf(ctx, entry(plan, 'i1')).parts).toEqual({ kind: 2, round: 1, readiness: 1, shared: 0 });
  });
});

describe('must-do and priority', () => {
  it('names the to-do items of the nearest round’s layer due before it as must-do', () => {
    const plan = planWith([[planItem('i1', { layer: 'kestrel', round: 'Screen' }), planItem('i2', { layer: 'kestrel', round: 'Screen', status: 'done' }), planItem('i3', { layer: 'northwind', round: 'Onsite' }), planItem('i4')]], layers('2027-01-14', '2026-12-24'));
    const ctx = replanContext(plan, TODAY);
    expect(nearestRound(ctx)).toEqual({ date: '2026-12-24', layers: new Set(['kestrel']) });
    expect(mustDoIds(ctx, entriesOf(plan))).toEqual(new Set(['i1']));
  });

  it('orders must-do first, then by value, then plan order', () => {
    const plan = planWith([[planItem('i1', { kind: 'review' }), planItem('i2', { kind: 'mock' }), planItem('i3', { kind: 'mock' }), planItem('i4', { layer: 'kestrel', round: 'Screen', kind: 'review' })]], layers('2027-01-14', '2026-12-24'));
    const ctx = replanContext(plan, TODAY);
    const all = entriesOf(plan);
    expect(byPriority(ctx, all, mustDoIds(ctx, all)).map((e) => e.item.id)).toEqual(['i4', 'i2', 'i3', 'i1']);
  });
});
