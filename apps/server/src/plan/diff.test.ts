import { describe, expect, it } from 'vitest';
import { diffOf } from './diff.ts';
import type { Proposal } from './options.ts';
import { planItem, planWith, replanContext } from './testing.ts';

// Today Tue Dec 29: week 2 of 3. Week 1's "a" was missed.
const before = planWith([
  [planItem('a', { day: 'mon', category: 'behavioral' })],
  [planItem('b', { day: 'mon', category: 'behavioral', layer: 'northwind', round: 'Onsite' }), planItem('c', { day: 'wed' })],
  [planItem('d', { day: 'mon', minutes: 60 })],
]);
const ctx = replanContext(before, '2026-12-29', { readiness: [{ layer: 'foundation', round: null, category: 'behavioral', label: 'almost' }, { layer: 'northwind', round: 'Onsite', category: 'behavioral', label: 'needs-work' }] });
const proposal = (plan = before, notes: Record<string, string> = {}, extra: Partial<Proposal> = {}): Proposal => ({ option: 'trim', input: { option: 'trim' }, summary: 'S', plan, notes: new Map(Object.entries(notes)), kept: [], warnings: [], ...extra });

describe('diffOf', () => {
  it('lists dropped, kept, moved and added items with their reasons and layers', () => {
    const after = planWith([
      [{ ...before.weeks[0]!.items[0]!, status: 'skipped' }],
      [planItem('b', { day: 'wed', category: 'behavioral', layer: 'northwind', round: 'Onsite' })],
      [planItem('d', { day: 'mon', minutes: 60 }), planItem('c', { day: 'wed' }), planItem('i9', { title: 'New drill', reason: 'Fresh start.' })],
    ]);
    const diff = diffOf(ctx, proposal(after, { a: 'lowest impact on your readiness', b: 'must-do for Northwind', c: 'no room in week 2' }, { kept: ['b'] }));
    expect(diff.changes).toEqual([
      { kind: 'drop', id: 'a', title: 'Item a', layerName: 'Foundation', fromWeek: 1, toWeek: null, reason: 'lowest impact on your readiness' },
      { kind: 'keep', id: 'b', title: 'Item b', layerName: 'Northwind', fromWeek: 2, toWeek: 2, reason: 'must-do for Northwind' },
      { kind: 'move', id: 'c', title: 'Item c', layerName: 'Foundation', fromWeek: 2, toWeek: 3, reason: 'no room in week 2' },
      { kind: 'add', id: 'i9', title: 'New drill', layerName: 'Foundation', fromWeek: null, toWeek: 3, reason: 'Fresh start.' },
    ]);
  });

  it('does not list a change of day alone, and lists removed items as dropped', () => {
    const after = planWith([[before.weeks[0]!.items[0]!], [planItem('b', { day: 'sat', category: 'behavioral', layer: 'northwind', round: 'Onsite' })], []]);
    expect(diffOf(ctx, proposal(after)).changes).toEqual([
      { kind: 'drop', id: 'c', title: 'Item c', layerName: 'Foundation', fromWeek: 2, toWeek: null, reason: 'dropped' },
      { kind: 'drop', id: 'd', title: 'Item d', layerName: 'Foundation', fromWeek: 3, toWeek: null, reason: 'dropped' },
    ]);
  });

  it('gives hours per week from this week on, before and after, with added time and weeks', () => {
    const after = { ...planWith([[], [], [], []]), weeks: [{ theme: 'w', items: [] }, { theme: 'w', items: [] }, { theme: 'w', extra_minutes: 60, items: [] }, { theme: 'w', items: [] }] };
    expect(diffOf(ctx, proposal(after)).weeks).toEqual([
      { number: 2, plannedBefore: 60, plannedAfter: 0, availableBefore: 300, availableAfter: 300 },
      { number: 3, plannedBefore: 60, plannedAfter: 0, availableBefore: 300, availableAfter: 360 },
      { number: 4, plannedBefore: 0, plannedAfter: 0, availableBefore: 0, availableAfter: 300 },
    ]);
  });

  it('gives the practice left toward each readiness target and warns when none is left', () => {
    const after = planWith([[{ ...before.weeks[0]!.items[0]!, status: 'skipped' }], [before.weeks[1]!.items[1]!], [before.weeks[2]!.items[0]!]]);
    const diff = diffOf(ctx, proposal(after));
    expect(diff.readiness).toEqual([{ layerName: 'Northwind', round: 'Onsite', categoryName: 'Behavioral', label: 'needs-work', minutesBefore: 30, minutesAfter: 0 }]);
    expect(diff.warnings).toContain('No practice left for Northwind · Onsite · Behavioral.');
  });

  it('warns about weeks that break a rule after the change, besides the proposal’s own warnings', () => {
    const after = planWith([[], [planItem('x', { minutes: 240 }), planItem('y', { minutes: 90 })], [before.weeks[1]!.items[0]!]]);
    expect(diffOf(ctx, proposal(after, {}, { warnings: ['Own warning.'] })).warnings).toEqual(['Own warning.', 'Week 2: Over by 30 min.', 'Week 3: Foundation is 0% of this week; the rules keep 25%.']);
  });
});
