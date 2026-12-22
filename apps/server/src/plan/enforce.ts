import { durationText, FOUNDATION, hoursText, type PlanItemFile, type RulesFile, type Trimmed, type WeekFile, type Weekday, WEEKDAYS, type WeekViewSchema } from '@interview-prep/shared';
import type { z } from 'zod';

/**
 * The plan rules applied in code after the planner answers (research R4, D-177). Every function is
 * pure; items keep the planner's order, which the prompt asks to be most important first.
 */

export const countsTowardFoundation = (item: PlanItemFile) => item.layer === FOUNDATION || item.also.includes(FOUNDATION);
export const totalMinutes = (items: readonly PlanItemFile[]) => items.reduce((sum, i) => sum + i.minutes, 0);
export const foundationMinutes = (items: readonly PlanItemFile[]) => totalMinutes(items.filter(countsTowardFoundation));
const mocks = (items: readonly PlanItemFile[]) => items.filter((i) => i.kind === 'mock').length;
/** Foundation time is at least `floor`% of the week's time (an empty week meets it). */
export const meetsFloor = (foundation: number, total: number, floor: number) => foundation * 100 >= floor * total;

/** The practice day nearest to `day` in the same week: 1 later, 1 earlier, 2 later, … */
export function nearestPracticeDay(day: Weekday, practiceDays: readonly Weekday[]): Weekday {
  const at = WEEKDAYS.indexOf(day);
  for (let distance = 1; distance < WEEKDAYS.length; distance += 1) {
    for (const candidate of [at + distance, at - distance]) {
      const weekday = WEEKDAYS[candidate];
      if (weekday && practiceDays.includes(weekday)) return weekday;
    }
  }
  return day;
}

export interface DayMove {
  id: string;
  from: Weekday;
  to: Weekday;
}

/** Items on a day that is not a practice day move to the nearest one (FR-010, FR-029). */
export function moveOffDays(items: readonly PlanItemFile[], practiceDays: readonly Weekday[]): { items: PlanItemFile[]; moved: DayMove[] } {
  const moved: DayMove[] = [];
  const next = items.map((item) => {
    if (item.day === undefined || practiceDays.includes(item.day)) return item;
    const to = nearestPracticeDay(item.day, practiceDays);
    moved.push({ id: item.id, from: item.day, to });
    return { ...item, day: to };
  });
  return { items: next, moved };
}

type Step = { items: PlanItemFile[]; dropped: PlanItemFile[] };

/** Drop the last item `pick` chooses while `over` holds. */
function dropWhile(items: readonly PlanItemFile[], over: (items: PlanItemFile[]) => boolean, pick: (items: PlanItemFile[]) => number): Step {
  let kept = [...items];
  const dropped: PlanItemFile[] = [];
  while (over(kept)) {
    const index = pick(kept);
    if (index < 0) break;
    dropped.push(kept[index]!);
    kept = kept.filter((_, i) => i !== index);
  }
  return { items: kept, dropped };
}

const lastIndex = (items: readonly PlanItemFile[], test: (item: PlanItemFile) => boolean) => items.findLastIndex(test);

function capMocks(items: readonly PlanItemFile[], max: number): Step {
  return dropWhile(items, (kept) => mocks(kept) > max, (kept) => lastIndex(kept, (i) => i.kind === 'mock'));
}

function keepFloor(items: readonly PlanItemFile[], floor: number): Step {
  return dropWhile(items, (kept) => !meetsFloor(foundationMinutes(kept), totalMinutes(kept), floor), (kept) => lastIndex(kept, (i) => !countsTowardFoundation(i)));
}

/** Drop from the end until the week fits; a foundation item only when the floor still holds without it. */
function fitCapacity(items: readonly PlanItemFile[], capacity: number, floor: number): Step {
  const keepsFloor = (kept: PlanItemFile[]) => (item: PlanItemFile) =>
    !countsTowardFoundation(item) || meetsFloor(foundationMinutes(kept) - item.minutes, totalMinutes(kept) - item.minutes, floor);
  return dropWhile(items, (kept) => totalMinutes(kept) > capacity, (kept) => {
    const index = lastIndex(kept, keepsFloor(kept));
    return index >= 0 ? index : kept.length - 1;
  });
}

export type Enforced = { ok: true; weeks: WeekFile[]; trimmed: Trimmed[] } | { ok: false; reason: string };

/**
 * Days, then mocks, then the floor, then capacity, week by week; or refuse the draft (D-177).
 * `capacities` gives a week its own minutes (014's rebuild: the time left this week, added time).
 */
export function enforcePlan(weeks: readonly WeekFile[], rules: RulesFile, weeklyMinutes: number, capacities: readonly number[] = []): Enforced {
  const trimmed: Trimmed[] = [];
  const result: WeekFile[] = [];
  for (const [index, week] of weeks.entries()) {
    const number = index + 1;
    const days = moveOffDays(week.items, rules.practice_days).items;
    if (foundationMinutes(days) === 0 && totalMinutes(days) > 0) return { ok: false, reason: `The planner's draft left week ${number} without foundation time. Try again.` };
    const capped = capMocks(days, rules.max_mocks_per_week);
    const floored = keepFloor(capped.items, rules.foundation_floor);
    const capacity = capacities[index] ?? weeklyMinutes;
    const fitted = fitCapacity(floored.items, capacity, rules.foundation_floor);
    const note = (why: string) => (item: PlanItemFile) => trimmed.push({ week: number, title: item.title, why });
    capped.dropped.forEach(note(`more than ${rules.max_mocks_per_week} mocks`));
    floored.dropped.forEach(note(`foundation below ${rules.foundation_floor}%`));
    fitted.dropped.forEach(note(`over ${hoursText(capacity)}`));
    result.push({ ...week, items: fitted.items });
  }
  if (result.every((w) => w.items.length === 0)) return { ok: false, reason: "The planner's draft has no items. Try again." };
  return { ok: true, weeks: result, trimmed };
}

/** A plan item left out by `trimIncoming`, with why. */
export interface TrimmedIncoming {
  item: PlanItemFile;
  why: string;
}

/**
 * 012's rules for a week a coach proposal touched (015, D-227): only `incoming` items (added or
 * moved in) are dropped, last first, while the week has too many mocks, is below the foundation
 * floor or is over `capacity`. The week's other items are never dropped.
 */
export function trimIncoming(items: readonly PlanItemFile[], incoming: ReadonlySet<string>, rules: RulesFile, capacity: number): { items: PlanItemFile[]; dropped: TrimmedIncoming[] } {
  const lastIncoming = (test: (i: PlanItemFile) => boolean) => (kept: PlanItemFile[]) => lastIndex(kept, (i) => incoming.has(i.id) && test(i));
  const mocksWord = rules.max_mocks_per_week === 1 ? 'mock' : 'mocks';
  const steps: [string, (kept: PlanItemFile[]) => boolean, (kept: PlanItemFile[]) => number][] = [
    [`more than ${rules.max_mocks_per_week} ${mocksWord}`, (kept) => mocks(kept) > rules.max_mocks_per_week, lastIncoming((i) => i.kind === 'mock')],
    [`foundation below ${rules.foundation_floor}%`, (kept) => !meetsFloor(foundationMinutes(kept), totalMinutes(kept), rules.foundation_floor), lastIncoming((i) => !countsTowardFoundation(i))],
    [`over ${hoursText(capacity)}`, (kept) => totalMinutes(kept) > capacity, lastIncoming(() => true)],
  ];
  let kept = [...items];
  const dropped: TrimmedIncoming[] = [];
  for (const [why, over, pick] of steps) {
    const step = dropWhile(kept, over, pick);
    kept = step.items;
    dropped.push(...step.dropped.map((item) => ({ item, why })));
  }
  return { items: kept, dropped };
}

type Flag = z.infer<typeof WeekViewSchema>['flags'][number];

/** What breaks the rules in a week after automatic changes; shown, never fixed (FR-031, the 014 seam). */
export function weekFlags(items: readonly PlanItemFile[], rules: RulesFile, weeklyMinutes: number): Flag[] {
  const flags: Flag[] = [];
  const total = totalMinutes(items);
  if (total > weeklyMinutes) flags.push({ kind: 'over-capacity', message: `Over by ${durationText(total - weeklyMinutes)}.` });
  const count = mocks(items);
  if (count > rules.max_mocks_per_week) flags.push({ kind: 'mocks', message: `${count} mocks planned; the rules allow ${rules.max_mocks_per_week}.` });
  const foundation = foundationMinutes(items);
  if (!meetsFloor(foundation, total, rules.foundation_floor)) {
    flags.push({ kind: 'floor', message: `Foundation is ${Math.round((foundation * 100) / total)}% of this week; the rules keep ${rules.foundation_floor}%.` });
  }
  return flags;
}
