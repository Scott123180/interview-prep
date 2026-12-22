import { describe, expect, it } from 'vitest';
import { reconcileRounds } from './adjust.ts';
import { planItem, planWith } from './testing.ts';

const keyed = (id: string) => planItem(id, { layer: 'northwind', round: 'Onsite', day: 'sat' });
// Weeks of Dec 21, Dec 28, Jan 4, Jan 11; the Onsite on Jan 14 is in week 4.
const plan = planWith([[planItem('i1')], [keyed('i2')], [keyed('i3'), planItem('i4', { layer: 'northwind' })], []]);
const rounds = (date: string | null, name = 'Onsite') => new Map([['northwind', [{ name, date }]]]);

describe('reconcileRounds', () => {
  it('moves the round’s items by the change in plan weeks and remembers the new date', () => {
    const result = reconcileRounds(plan, rounds('2027-01-21'));
    expect(result.shifts).toEqual([{ layer: 'northwind', name: 'Onsite', from: '2027-01-14', to: '2027-01-21', before: [{ id: 'i2', week: 2, day: 'sat' }, { id: 'i3', week: 3, day: 'sat' }], after: [{ id: 'i2', week: 3, day: 'sat' }, { id: 'i3', week: 4, day: 'sat' }] }]);
    expect(result.plan.weeks.map((w) => w.items.map((i) => i.id))).toEqual([['i1'], [], ['i4', 'i2'], ['i3']]);
    expect(result.plan.layers[1]!.rounds).toEqual([{ name: 'Onsite', date: '2027-01-21' }]);
    expect(result.changed).toBe(true);
  });

  it('keeps items inside the plan’s weeks', () => {
    const result = reconcileRounds(plan, rounds('2027-01-01'));
    expect(result.shifts[0]!.after.map((p) => p.week)).toEqual([1, 1]);
  });

  it('moves nothing within the same week but still remembers the date', () => {
    const result = reconcileRounds(plan, rounds('2027-01-15'));
    expect(result.shifts).toEqual([]);
    expect(result.plan.layers[1]!.rounds[0]!.date).toBe('2027-01-15');
    expect(result.changed).toBe(true);
  });

  it('changes nothing when dates agree, a round lost its date or was removed, or the role cannot be read', () => {
    for (const roles of [rounds('2027-01-14'), rounds(null), rounds('2027-01-21', 'Final'), new Map()]) {
      expect(reconcileRounds(plan, roles)).toEqual({ plan, shifts: [], changed: false });
    }
  });

  it('starts remembering a round that got a date when its items have none yet', () => {
    const fresh = { ...plan, layers: [plan.layers[0]!, { ...plan.layers[1]!, rounds: [] }] };
    const result = reconcileRounds(fresh, rounds('2027-01-14'));
    expect(result.plan.layers[1]!.rounds).toEqual([{ name: 'Onsite', date: '2027-01-14' }]);
    expect(result.shifts).toEqual([]);
  });
});
