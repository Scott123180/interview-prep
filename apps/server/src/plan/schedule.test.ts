import type { ItemState, PlanFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { scheduleOf } from './schedule.ts';
import { planItem, planWith, replanContext } from './testing.ts';

// Week 1 is Dec 21-27 (Mon-Sun), week 2 Dec 28-Jan 3, week 3 Jan 4-10. 300 minutes a week.
const at = (plan: PlanFile, today: string, states: Record<string, ItemState> = {}) => scheduleOf(replanContext(plan, today, { states: new Map(Object.entries(states)) }));
const soon = (date: string) => ({ layers: [{ id: 'foundation', summary: 'Core.', rounds: [] }, { id: 'northwind', summary: 'Design.', rounds: [{ name: 'Onsite', date }] }] });

describe('scheduleOf', () => {
  it('is on track when everything due before today is done or skipped', () => {
    const plan = planWith([[planItem('i1', { day: 'mon', status: 'done' }), planItem('i2', { day: 'mon', status: 'skipped' }), planItem('i3', { day: 'mon' }), planItem('i4', { day: 'sat' })]]);
    expect(at(plan, '2026-12-22', { i3: 'done' })).toMatchObject({ state: 'on-track', label: 'On track', headline: null, missed: { items: 0, minutes: 0, weeks: 0 } });
  });

  it('counts an item without a day as due on its week’s Sunday', () => {
    const plan = planWith([[planItem('i1')], []]);
    expect(at(plan, '2026-12-27').missed.items).toBe(0);
    expect(at(plan, '2026-12-28').missed.items).toBe(1);
  });

  it('never counts conditional or research-later items as missed', () => {
    const plan = planWith([[planItem('i1', { day: 'mon', condition: 'If they reply' }), planItem('i2', { day: 'mon', kind: 'research-later' })]]);
    expect(at(plan, '2026-12-22').state).toBe('on-track');
  });

  it('is slightly behind up to a quarter of the weekly minutes, and says so', () => {
    const plan = planWith([[planItem('i1', { day: 'mon', minutes: 45 }), planItem('i2', { day: 'mon', minutes: 30 })]]);
    const schedule = at(plan, '2026-12-22');
    expect(schedule).toMatchObject({ state: 'slightly-behind', label: 'Slightly behind', missed: { items: 2, minutes: 75, weeks: 1 }, headline: '2 items behind (1.3 h).' });
    expect(schedule.reasons).toEqual(['2 items missed (1.3 h) this week.']);
  });

  it('is behind above a quarter of the weekly minutes, with the weeks the misses span', () => {
    const plan = planWith([[planItem('i1', { day: 'mon', minutes: 60 })], [planItem('i2', { day: 'mon', minutes: 30 })]]);
    const schedule = at(plan, '2026-12-29');
    expect(schedule).toMatchObject({ state: 'behind', label: 'Behind', missed: { items: 2, minutes: 90, weeks: 2 }, headline: '2 items behind (1.5 h).' });
    expect(schedule.reasons[0]).toBe('2 items missed (1.5 h) over 2 weeks.');
  });

  it('is at risk when a round in the next 14 days has a missed item', () => {
    const plan = planWith([[planItem('i1', { layer: 'northwind', round: 'Onsite', day: 'mon', minutes: 30 })], []], soon('2027-01-01'));
    const schedule = at(plan, '2026-12-29');
    expect(schedule.state).toBe('at-risk');
    expect(schedule.rounds).toEqual([{ layer: 'northwind', layerName: 'Northwind', name: 'Onsite', date: '2027-01-01', days: 3, openItems: 1, openMinutes: 30, minutesLeft: 0, missedItems: 1, atRisk: true }]);
    expect(schedule.headline).toBe("Northwind's Onsite is in 3 days with 1 item open (30 min).");
  });

  it('is at risk when a round’s open items need more time than the practice days left before it', () => {
    const plan = planWith([[], [planItem('i1', { layer: 'northwind', day: 'thu', minutes: 30 })]], soon('2027-01-01'));
    expect(at(plan, '2026-12-29').rounds[0]).toMatchObject({ openMinutes: 30, minutesLeft: 0, missedItems: 0, atRisk: true });
    const allDays = { ...plan, rules: { ...plan.rules, practice_days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as PlanFile['rules']['practice_days'] } };
    expect(at(allDays, '2026-12-29')).toMatchObject({ state: 'on-track', reasons: ["Northwind's Onsite is in 3 days."] });
    expect(at(allDays, '2026-12-29').rounds[0]).toMatchObject({ minutesLeft: 128, atRisk: false });
  });

  it('says today and tomorrow for near rounds and ignores rounds beyond 14 days', () => {
    const plan = planWith([[], [planItem('i1', { layer: 'northwind', round: 'Onsite', day: 'mon', minutes: 30 })]], soon('2026-12-29'));
    expect(at(plan, '2026-12-29').headline).toBe("Northwind's Onsite is today with 1 item open (30 min).");
    expect(at(plan, '2026-12-28').reasons).toEqual(["Northwind's Onsite is tomorrow."]);
    expect(at(planWith([[]], soon('2027-01-14')), '2026-12-22').rounds).toEqual([]);
  });

  it('is on track without reasons before the plan starts and after it ends', () => {
    const plan = planWith([[planItem('i1', { day: 'mon' })]]);
    expect(at(plan, '2026-12-20')).toMatchObject({ state: 'on-track', reasons: [] });
    expect(at(plan, '2027-01-05')).toMatchObject({ state: 'on-track', reasons: [] });
  });
});
