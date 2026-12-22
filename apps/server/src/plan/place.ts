import { PLAN_LIMITS, type PlanFile, type PlanItemFile, weekCapacity, weekdayOf, type Weekday, WEEKDAYS } from '@interview-prep/shared';
import { currentWeek, dueDay, type Entry, isOpen, type ReplanContext, weekdayIndex } from './context.ts';
import { countsTowardFoundation, foundationMinutes, meetsFloor, nearestPracticeDay, totalMinutes } from './enforce.ts';
import { deadlineOf, valueOf } from './value.ts';

/** Room, slots and placement of moving items (research R5, D-215). Pure. */

const practiceDays = (plan: PlanFile): Weekday[] => WEEKDAYS.filter((d) => plan.rules.practice_days.includes(d));

/** Minutes a week can still take besides `staying`; this week only as much as its practice days left allow. */
export function roomOf(ctx: ReplanContext, plan: PlanFile, week: number, staying: readonly PlanItemFile[]): number {
  const capacity = weekCapacity(plan, week - 1);
  const room = capacity - totalMinutes(staying);
  if (week !== currentWeek(plan, ctx.today)) return room;
  const days = practiceDays(plan);
  const left = days.filter((d) => weekdayIndex(d) >= weekdayIndex(weekdayOf(ctx.today))).length;
  const ahead = staying.filter((i) => isOpen(ctx, i) && dueDay(plan, week, i.day) >= ctx.today);
  return Math.min(room, Math.floor((capacity * left) / days.length) - totalMinutes(ahead));
}

/** The day an item would take in `week`, or null when it cannot go there (an earlier week, or no practice day left). */
export function slotOf(ctx: ReplanContext, plan: PlanFile, item: PlanItemFile, week: number): { day: Weekday | undefined } | null {
  const current = currentWeek(plan, ctx.today);
  if (current === null || week < current) return null;
  const days = practiceDays(plan);
  if (week > current) return { day: item.day && !days.includes(item.day) ? nearestPracticeDay(item.day, days) : item.day };
  const today = weekdayIndex(weekdayOf(ctx.today));
  const first = days.find((d) => weekdayIndex(d) >= today);
  if (first === undefined) return null;
  if (item.day === undefined) return { day: undefined };
  return { day: days.includes(item.day) && weekdayIndex(item.day) >= today ? item.day : first };
}

const withDay = (item: PlanItemFile, day: Weekday | undefined): PlanItemFile => {
  const { day: _old, ...rest } = item;
  return day === undefined ? rest : { ...rest, day };
};

export interface PlaceOptions {
  mode: 'drop' | 'keep';
  /** The plan whose week capacities apply (Add time passes one with extra minutes). */
  plan?: PlanFile;
  /** First week an entry may go to; default its own week, or this week for earlier ones. */
  start?: (entry: Entry) => number;
  /** Last week an entry may go to; default the plan's last week. */
  last?: (entry: Entry) => number;
}

export interface Placed {
  entries: Entry[];
  dropped: Entry[];
  unplaced: Entry[];
}

/** Where one entry fits first among `entries`, or null. */
function fit(ctx: ReplanContext, plan: PlanFile, entries: readonly Entry[], entry: Entry, weeks: { from: number; to: number }): Entry | null {
  const deadline = deadlineOf(ctx, entry);
  for (let week = weeks.from; week <= weeks.to; week += 1) {
    const slot = slotOf(ctx, plan, entry.item, week);
    if (!slot || (deadline !== null && dueDay(plan, week, slot.day) >= deadline)) continue;
    const staying = entries.filter((e) => e.week === week).map((e) => e.item);
    if (staying.length >= PLAN_LIMITS.itemsPerWeek) continue;
    const mocks = staying.filter((i) => i.kind === 'mock').length;
    if (entry.item.kind === 'mock' && mocks >= plan.rules.max_mocks_per_week) continue;
    if (entry.item.minutes <= roomOf(ctx, plan, week, staying)) return { ...entry, week, item: withDay(entry.item, slot.day) };
  }
  return null;
}

/** Place `pool` (in its order) among the other entries: first week with a slot, room and mock space, before its deadline. */
export function place(ctx: ReplanContext, entries: readonly Entry[], pool: readonly Entry[], options: PlaceOptions): Placed {
  const plan = options.plan ?? ctx.plan;
  const current = currentWeek(plan, ctx.today) ?? plan.weeks.length + 1;
  const moving = new Set(pool.map((e) => e.item.id));
  const result = entries.filter((e) => !moving.has(e.item.id));
  const dropped: Entry[] = [];
  const unplaced: Entry[] = [];
  for (const entry of pool) {
    const weeks = { from: options.start?.(entry) ?? Math.max(entry.week, current), to: options.last?.(entry) ?? plan.weeks.length };
    const placed = fit(ctx, plan, result, entry, weeks);
    if (placed) result.push(placed);
    else if (options.mode === 'drop') dropped.push(entry);
    else unplaced.push(entry);
  }
  // In keep mode what has no room stays where it was, after everything else is placed.
  return { entries: [...result, ...unplaced], dropped, unplaced };
}

/** From this week on, drop the lowest-value placed overlay-only items (not must-do) of a week below the foundation floor. */
export function floorDrops(ctx: ReplanContext, entries: readonly Entry[], placed: ReadonlySet<string>, mustDo: ReadonlySet<string>): { entries: Entry[]; dropped: Entry[] } {
  let kept = [...entries];
  const dropped: Entry[] = [];
  const current = currentWeek(ctx.plan, ctx.today) ?? 1;
  for (let week = current; week <= Math.max(...kept.map((e) => e.week), current); week += 1) {
    for (;;) {
      const items = kept.filter((e) => e.week === week);
      if (meetsFloor(foundationMinutes(items.map((e) => e.item)), totalMinutes(items.map((e) => e.item)), ctx.plan.rules.foundation_floor)) break;
      const candidates = items.filter((e) => placed.has(e.item.id) && !countsTowardFoundation(e.item) && !mustDo.has(e.item.id));
      if (candidates.length === 0) break;
      const lowest = candidates.reduce((low, e) => (valueOf(ctx, e).total <= valueOf(ctx, low).total ? e : low));
      dropped.push(lowest);
      kept = kept.filter((e) => e !== lowest);
    }
  }
  return { entries: kept, dropped };
}

/** Dropped items of weeks before `current` stay as skipped; later ones leave the plan (FR-015). */
export function applyDrops(entries: readonly Entry[], dropped: readonly Entry[], current: number): Entry[] {
  return [...entries, ...dropped.filter((e) => e.week < current).map((e) => ({ ...e, item: { ...e.item, status: 'skipped' as const } }))];
}
