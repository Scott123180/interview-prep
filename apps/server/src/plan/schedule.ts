import { addDays, daysBetween, FOUNDATION, ON_TRACK_SCHEDULE, REPLAN_LIMITS, SCHEDULE_LABELS, type ScheduleState, type ScheduleView, type WatchedRound, weekdayOf } from '@interview-prep/shared';
import { amount, currentWeek, dueDay, type Entry, entriesOf, isCounted, isMissed, isOpen, plural, type ReplanContext } from './context.ts';
import { totalMinutes } from './enforce.ts';

/** Where the plan stands against today (research R1-R2, D-212). Pure; no AI. */

export const missedEntries = (ctx: ReplanContext): Entry[] => entriesOf(ctx.plan).filter((e) => isMissed(ctx, e));

/** Missed minutes above which the plan is "behind" rather than "slightly behind". */
export const slightLimit = (weeklyMinutes: number) => (weeklyMinutes * REPLAN_LIMITS.slightShare) / 100;

/** Practice time from today up to the day before `date`, at the plan's weekly pace. */
function minutesBefore(ctx: ReplanContext, date: string): number {
  const { practice_days: days } = ctx.plan.rules;
  let count = 0;
  for (let d = ctx.today; d < date; d = addDays(d, 1)) if (days.includes(weekdayOf(d))) count += 1;
  return Math.floor((count * ctx.plan.weekly_minutes) / days.length);
}

/** Dated rounds of overlays from today to 14 days ahead, with their open items. */
export function watchedRounds(ctx: ReplanContext): WatchedRound[] {
  const last = addDays(ctx.today, REPLAN_LIMITS.watchDays);
  const entries = entriesOf(ctx.plan);
  return ctx.plan.layers.filter((l) => l.id !== FOUNDATION).flatMap((layer) => layer.rounds.filter((r) => r.date >= ctx.today && r.date <= last).map((round) => {
    const open = entries.filter((e) => e.item.layer === layer.id && (e.item.round === undefined || e.item.round === round.name) && isCounted(e.item) && isOpen(ctx, e.item) && dueDay(ctx.plan, e.week, e.item.day) <= round.date);
    const openMinutes = totalMinutes(open.map((e) => e.item));
    const missedItems = open.filter((e) => isMissed(ctx, e)).length;
    const minutesLeft = minutesBefore(ctx, round.date);
    return {
      layer: layer.id, layerName: ctx.names.get(layer.id) ?? layer.id, name: round.name, date: round.date, days: daysBetween(ctx.today, round.date),
      openItems: open.length, openMinutes, minutesLeft, missedItems, atRisk: missedItems > 0 || openMinutes > minutesLeft,
    };
  })).sort((a, b) => a.date.localeCompare(b.date));
}

const when = (days: number) => (days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`);
const roundText = (r: WatchedRound) => `${r.layerName}'s ${r.name} is ${when(r.days)}${r.atRisk ? ` with ${plural(r.openItems, 'item')} open (${amount(r.openMinutes)})` : ''}.`;

function stateOf(missedMinutes: number, rounds: readonly WatchedRound[], weeklyMinutes: number): ScheduleState {
  if (rounds.some((r) => r.atRisk)) return 'at-risk';
  if (missedMinutes > slightLimit(weeklyMinutes)) return 'behind';
  return missedMinutes > 0 ? 'slightly-behind' : 'on-track';
}

/** The state, its plain reasons and the banner's headline (FR-001-FR-005). */
export function scheduleOf(ctx: ReplanContext): ScheduleView {
  const current = currentWeek(ctx.plan, ctx.today);
  if (current === null) return ON_TRACK_SCHEDULE;
  const missed = missedEntries(ctx);
  const minutes = totalMinutes(missed.map((e) => e.item));
  const weeks = missed.length === 0 ? 0 : current - Math.min(...missed.map((e) => e.week)) + 1;
  const rounds = watchedRounds(ctx);
  const state = stateOf(minutes, rounds, ctx.plan.weekly_minutes);
  const missedText = missed.length === 0 ? [] : [`${plural(missed.length, 'item')} missed (${amount(minutes)}) ${weeks > 1 ? `over ${weeks} weeks` : 'this week'}.`];
  const risky = rounds.filter((r) => r.atRisk).map(roundText);
  const headline = state === 'at-risk' ? risky[0]! : state === 'on-track' ? null : `${plural(missed.length, 'item')} behind (${amount(minutes)}).`;
  return {
    state, label: SCHEDULE_LABELS[state], headline,
    reasons: [...missedText, ...risky, ...rounds.filter((r) => !r.atRisk).map(roundText)],
    missed: { items: missed.length, minutes, weeks }, rounds,
  };
}
