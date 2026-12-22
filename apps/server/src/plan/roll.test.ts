import type { PlanFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { rollForward } from './roll.ts';
import { rollSummary } from './summaries.ts';
import { idsByWeek, planItem, planWith, replanContext } from './testing.ts';

// Week 1 is Mon Dec 21-Sun Dec 27, week 2 from Dec 28. Practice days Mon, Wed, Sat; 300 minutes a week (75 = 25%).
const RULES = { rules: { practice_days: ['mon', 'wed', 'sat'], max_mocks_per_week: 1, foundation_floor: 25 } } satisfies Partial<PlanFile>;
const roll = (plan: PlanFile, today: string) => rollForward(replanContext(plan, today));

describe('rollForward', () => {
  it('moves a missed item to this week’s next practice day and marks it rolled', () => {
    const plan = planWith([[planItem('i1', { day: 'mon', minutes: 30 })], []], RULES);
    const result = roll(plan, '2026-12-23')!;
    expect(result.moves).toEqual([{ id: 'i1', title: 'Item i1', before: { id: 'i1', week: 1, day: 'mon' }, after: { id: 'i1', week: 1, day: 'wed' } }]);
    expect(result.plan.weeks[0]!.items[0]).toMatchObject({ day: 'wed', rolled: true });
  });

  it('uses a later week when this week has no room or no practice day left', () => {
    const full = planWith([[planItem('i1', { day: 'mon', minutes: 30 }), planItem('i2', { day: 'sat', minutes: 200 })], []], RULES);
    expect(roll(full, '2026-12-23')!.moves[0]!.after).toEqual({ id: 'i1', week: 2, day: 'mon' });
    const late = planWith([[planItem('i1', { day: 'mon', minutes: 30 })], []], RULES);
    expect(idsByWeek(roll(late, '2026-12-27')!.plan)).toEqual([[], ['i1']]);
  });

  it('never moves an item on or after its round, nor past the mock limit', () => {
    const keyed = planWith([[planItem('i1', { layer: 'northwind', round: 'Onsite', day: 'mon', minutes: 30 })], []], {
      ...RULES, layers: [{ id: 'foundation', summary: 'Core.', rounds: [] }, { id: 'northwind', summary: 'Design.', rounds: [{ name: 'Onsite', date: '2026-12-26' }] }],
    });
    expect(roll(keyed, '2026-12-26')).toBeNull();
    const mocks = planWith([[planItem('i1', { day: 'mon', kind: 'mock', minutes: 30 }), planItem('i2', { day: 'sat', kind: 'mock', minutes: 30 })], [planItem('i3', { kind: 'mock', day: 'mon' })]], RULES);
    expect(roll(mocks, '2026-12-23')).toBeNull();
  });

  it('rolls an item at most once', () => {
    const plan = planWith([[planItem('i1', { day: 'mon', minutes: 30, rolled: true })], []], RULES);
    expect(roll(plan, '2026-12-23')).toBeNull();
  });

  it('does nothing when on track or behind by more than a quarter of the week', () => {
    expect(roll(planWith([[planItem('i1', { day: 'sat' })]], RULES), '2026-12-23')).toBeNull();
    expect(roll(planWith([[planItem('i1', { day: 'mon', minutes: 80 })], []], RULES), '2026-12-23')).toBeNull();
  });
});

describe('rollSummary', () => {
  it('names each move: a day this week or a later week', () => {
    const moves = [
      { id: 'i1', title: 'Estimates drill', before: { id: 'i1', week: 1, day: 'mon' as const }, after: { id: 'i1', week: 2, day: 'thu' as const } },
      { id: 'i2', title: 'Safety story', before: { id: 'i2', week: 1, day: null }, after: { id: 'i2', week: 3, day: null } },
    ];
    expect(rollSummary(moves, 2)).toBe('Moved 2 missed items forward: Estimates drill → Thu, Safety story → week 3.');
  });
});
