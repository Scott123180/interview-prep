import { type PlanFile, type RulesFile, WEEKDAY_LABELS, weekOf } from '@interview-prep/shared';
import type { RoundShift } from './adjust.ts';
import type { RollMove } from './roll.ts';

/** The one-line summaries of change-log entries (contracts/files.md). */

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const shortDate = (day: string) => new Date(`${day}T00:00:00.000Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** "Built your plan: 4 weeks, foundation + 1 role overlay". */
export function buildSummary(plan: PlanFile, revision: boolean): string {
  const overlays = plan.layers.length - 1;
  const layers = overlays === 0 ? 'foundation only' : `foundation + ${plural(overlays, 'role overlay')}`;
  return `${revision ? 'Rebuilt' : 'Built'} your plan: ${plural(plan.weeks.length, 'week')}, ${layers}`;
}

const days = (r: RulesFile) => r.practice_days.map((d) => WEEKDAY_LABELS[d]).join(', ');

/** "Rules: practice days Mon, Wed (was Mon, Wed, Sat); 1 item moved". */
export function rulesSummary(before: RulesFile, after: RulesFile, moved: number): string {
  const parts: string[] = [];
  if (days(before) !== days(after)) parts.push(`practice days ${days(after)} (was ${days(before)})`);
  if (before.max_mocks_per_week !== after.max_mocks_per_week) parts.push(`at most ${plural(after.max_mocks_per_week, 'mock')} a week (was ${before.max_mocks_per_week})`);
  if (before.foundation_floor !== after.foundation_floor) parts.push(`foundation at least ${after.foundation_floor}% (was ${before.foundation_floor}%)`);
  return `Rules: ${parts.join(', ')}${moved > 0 ? `; ${plural(moved, 'item')} moved` : ''}`;
}

/** "Northwind Robotics's Onsite moved from Jan 14 to Jan 21: 2 items moved 1 week later." */
export function shiftSummary(shift: RoundShift, company: string, start: string): string {
  const delta = weekOf(start, shift.to) - weekOf(start, shift.from);
  const direction = `${plural(Math.abs(delta), 'week')} ${delta > 0 ? 'later' : 'earlier'}`;
  return `${company}'s ${shift.name} moved from ${shortDate(shift.from)} to ${shortDate(shift.to)}: ${plural(shift.after.length, 'item')} moved ${direction}.`;
}

/** "Moved 2 missed items forward: Estimates drill → Thu, Safety story → week 3." (014, research R3) */
export function rollSummary(moves: readonly RollMove[], current: number): string {
  const where = (m: RollMove) => (m.after.week === current && m.after.day ? WEEKDAY_LABELS[m.after.day] : `week ${m.after.week}`);
  return `Moved ${plural(moves.length, 'missed item')} forward: ${moves.map((m) => `${m.title} → ${where(m)}`).join(', ')}.`;
}
