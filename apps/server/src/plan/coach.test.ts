import type { CoachChange, PlanFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { coachProposal } from './coach.ts';
import { idsByWeek, planItem, planWith, replanContext } from './testing.ts';

/*
 * Today is Tue Dec 29, week 2 of 3 (weeks start Dec 21, Dec 28, Jan 4). 4 h a week, practice
 * Mon/Wed/Sat, at most 1 mock a week, foundation floor 25%. i1 (week 1) was missed, i2 is done.
 */
const TODAY = '2026-12-29';
const PLAN: PlanFile = planWith(
  [
    [planItem('i1', { day: 'mon', minutes: 60 }), planItem('i2', { day: 'mon', minutes: 30, status: 'done' })],
    [planItem('i3', { day: 'wed', minutes: 60 }), planItem('i4', { layer: 'northwind', kind: 'mock', day: 'sat', minutes: 60 }), planItem('i5', { layer: 'northwind', kind: 'research-later', minutes: 30 })],
    [planItem('i6', { day: 'mon', minutes: 60 }), planItem('i7', { layer: 'northwind', kind: 'mock', day: 'sat', minutes: 60 })],
  ],
  { weekly_minutes: 240, rules: { practice_days: ['mon', 'wed', 'sat'], max_mocks_per_week: 1, foundation_floor: 25 } },
);
const ctx = replanContext(PLAN, TODAY);
const propose = (changes: CoachChange[], plan = PLAN) => coachProposal(replanContext(plan, TODAY), { summary: 'Lighter week', changes });

describe('coachProposal: changes', () => {
  it('drops an item of this week and marks a missed item of an earlier week skipped', () => {
    const result = propose([{ op: 'drop', item: 'i5', reason: 'research can wait' }, { op: 'drop', item: 'i1' }]);
    expect(idsByWeek(result.proposal!.plan)).toEqual([['i1', 'i2'], ['i3', 'i4'], ['i6', 'i7']]);
    expect(result.proposal!.plan.weeks[0]!.items[0]!.status).toBe('skipped');
    expect(result.proposal!.notes.get('i5')).toBe('research can wait');
    expect(result.proposal!.notes.get('i1')).toBe('the coach proposes dropping it');
    expect(result.warnings).toEqual([]);
  });

  it('moves an item to a later week and day, and a day already gone this week to the next practice day', () => {
    const result = propose([{ op: 'move', item: 'i3', week: 3, day: 'wed' }, { op: 'move', item: 'i1', week: 2, day: 'mon' }]);
    const plan = result.proposal!.plan;
    expect(idsByWeek(plan)).toEqual([['i2'], ['i1', 'i4', 'i5'], ['i3', 'i6', 'i7']]);
    expect(plan.weeks[2]!.items.find((i) => i.id === 'i3')!.day).toBe('wed');
    expect(plan.weeks[1]!.items.find((i) => i.id === 'i1')!.day).toBe('wed');
    expect(result.proposal!.notes.get('i3')).toBe('moved to week 3');
  });

  it('moves an item onto a non-practice day to the nearest practice day (012 rule)', () => {
    const plan = propose([{ op: 'move', item: 'i6', week: 3, day: 'tue' }]).proposal!.plan;
    expect(plan.weeks[2]!.items.find((i) => i.id === 'i6')!.day).toBe('wed');
  });

  it('adds an item with the next id', () => {
    const result = propose([{ op: 'add', week: 3, title: 'Design mock', kind: 'drill', minutes: 45, layer: 'foundation', category: 'system-design', day: 'wed', reason: 'weakest round' }]);
    const added = result.proposal!.plan.weeks[2]!.items.at(-1)!;
    expect(added).toMatchObject({ id: 'i8', title: 'Design mock', layer: 'foundation', also: [], kind: 'drill', minutes: 45, category: 'system-design', day: 'wed', reason: 'weakest round' });
  });

  it("sets a week's hours, fewer than the weekly time included", () => {
    const plan = propose([{ op: 'hours', week: 3, hours: 2 }]).proposal!.plan;
    expect(plan.weeks[2]!.extra_minutes).toBe(-120);
    expect(propose([{ op: 'hours', week: 3, hours: 4 }]).proposal).toBeNull();
    expect(propose([{ op: 'hours', week: 3, hours: 5 }]).proposal!.plan.weeks[2]!.extra_minutes).toBe(60);
  });
});

describe('coachProposal: checks (D-227)', () => {
  it('leaves out unknown, done and past-week changes with a warning each', () => {
    const result = propose([
      { op: 'drop', item: 'i99' },
      { op: 'drop', item: 'i2' },
      { op: 'move', item: 'i3', week: 1 },
      { op: 'add', week: 2, title: 'X', kind: 'drill', minutes: 30, layer: 'kestrel' },
      { op: 'add', week: 2, title: 'Y', kind: 'drill', minutes: 30, layer: 'foundation', category: 'astrology' },
      { op: 'hours', week: 9, hours: 2 },
      { op: 'hours', week: 3, hours: 30 },
      { op: 'drop', item: 'i5' },
    ]);
    expect(result.warnings).toEqual([
      'Left out: there is no item i99 in your plan.',
      'Left out: “Item i2” is already done.',
      'Left out: week 1 is not this week or later.',
      'Left out: “kestrel” is not a layer of your plan.',
      'Left out: “astrology” is not a category of your question bank.',
      'Left out: week 9 is not this week or later.',
      'Left out: week 3 can have at most 24 h.',
    ]);
    expect(result.proposal!.warnings).toEqual(result.warnings);
  });

  it('is invalid when no change can be used', () => {
    const result = propose([{ op: 'drop', item: 'i99' }]);
    expect(result.proposal).toBeNull();
    expect(result.problem).toBe('None of the coach’s changes fit your plan: Left out: there is no item i99 in your plan.');
  });

  it('is invalid when the plan has no current week', () => {
    const result = coachProposal(replanContext(PLAN, '2027-03-01'), { summary: 'x', changes: [{ op: 'drop', item: 'i6' }] });
    expect(result.problem).toBe('Your plan has ended, so it cannot be changed. Build a new one in Getting started.');
  });
});

describe('coachProposal: rule enforcement on incoming items (D-227)', () => {
  it('does not add a mock over the weekly mock limit', () => {
    const result = propose([{ op: 'add', week: 3, title: 'Extra mock', kind: 'mock', minutes: 30, layer: 'foundation' }, { op: 'add', week: 3, title: 'Story', kind: 'story', minutes: 30, layer: 'foundation' }]);
    expect(idsByWeek(result.proposal!.plan)[2]).toEqual(['i6', 'i7', 'i9']);
    expect(result.warnings).toEqual(['Not added: “Extra mock” (more than 1 mock in week 3).']);
  });

  it('keeps a moved item where it was when its new week has no time for it', () => {
    const result = propose([{ op: 'move', item: 'i4', week: 3 }, { op: 'hours', week: 3, hours: 2 }]);
    expect(idsByWeek(result.proposal!.plan)).toEqual([['i1', 'i2'], ['i3', 'i4', 'i5'], ['i6', 'i7']]);
    expect(result.warnings).toContain('Not moved: “Item i4” stays in week 2 (more than 1 mock in week 3).');
  });

  it('never drops the items already in the week, even when the new hours are too few', () => {
    const result = propose([{ op: 'hours', week: 3, hours: 1 }]);
    expect(idsByWeek(result.proposal!.plan)[2]).toEqual(['i6', 'i7']);
    expect(result.warnings).toEqual([]);
  });

  it('does not add an overlay item that takes the week below the foundation floor', () => {
    const plan = planWith([[], [planItem('i3', { day: 'wed', minutes: 30 })], []], { weekly_minutes: 240, rules: PLAN.rules });
    const result = propose([{ op: 'add', week: 2, title: 'Northwind research', kind: 'drill', minutes: 120, layer: 'northwind' }], plan);
    expect(result.proposal).toBeNull();
    expect(result.problem).toContain('Not added: “Northwind research” (foundation below 25% in week 2).');
  });

  it('does not add an item over the week time', () => {
    const result = propose([{ op: 'add', week: 3, title: 'Long drill', kind: 'drill', minutes: 150, layer: 'foundation' }, { op: 'drop', item: 'i5' }]);
    expect(result.warnings).toEqual(['Not added: “Long drill” (over 4 h in week 3).']);
  });
});

it('keeps unrelated context untouched', () => {
  expect(ctx.plan).toBe(PLAN);
});
