import {
  addDays,
  dayInWeek,
  type ItemState,
  type PlanFile,
  type PlanItemFile,
  type ReadinessLabel,
  weekOf,
  WEEKDAYS,
  type Weekday,
} from '@interview-prep/shared';

/**
 * What every re-plan rule reads (specs/014-replan/research.md): the plan, today, each item's state
 * (012's `progressOf`), the readiness labels of the plan's targets and display names. Pure data.
 */
export interface ReplanContext {
  plan: PlanFile;
  today: string;
  states: ReadonlyMap<string, ItemState>;
  readiness: readonly { layer: string; round: string | null; category: string; label: ReadinessLabel }[];
  /** Layer id → "Foundation" or the company. */
  names: ReadonlyMap<string, string>;
  /** Category id → name. */
  categories: ReadonlyMap<string, string>;
}

/** An item at its place: its plan week (1-based) and its order in the whole plan. */
export interface Entry {
  item: PlanItemFile;
  week: number;
  order: number;
}

export const entriesOf = (plan: PlanFile): Entry[] => {
  let order = 0;
  return plan.weeks.flatMap((w, i) => w.items.map((item) => ({ item, week: i + 1, order: order++ })));
};

/** The plan with `entries` as its items, in plan order within each week; `weeks` may grow it. */
export function planOf(plan: PlanFile, entries: readonly Entry[], weeks = plan.weeks.length): PlanFile {
  const sorted = [...entries].sort((a, b) => a.order - b.order);
  const base = Array.from({ length: weeks }, (_, i) => plan.weeks[i] ?? { theme: 'Extra week', items: [] });
  return { ...plan, weeks: base.map((w, i) => ({ ...w, items: sorted.filter((e) => e.week === i + 1).map((e) => e.item) })) };
}

/** The current plan week, or null before the start and after the end. */
export function currentWeek(plan: PlanFile, today: string): number | null {
  const week = weekOf(plan.start, today);
  return week >= 1 && week <= plan.weeks.length ? week : null;
}

/** An item's due day: its weekday in its week, else the week's Sunday (research R1). */
export const dueDay = (plan: Pick<PlanFile, 'start'>, week: number, day: Weekday | undefined): string =>
  day ? dayInWeek(plan.start, week, day) : addDays(plan.start, week * 7 - 1);

/** Items that can be missed: no condition and not "research later" (D-212). */
export const isCounted = (item: PlanItemFile) => item.condition === undefined && item.kind !== 'research-later';

export const stateOf = (ctx: Pick<ReplanContext, 'states'>, item: PlanItemFile): ItemState => item.status ?? ctx.states.get(item.id) ?? 'todo';
export const isOpen = (ctx: Pick<ReplanContext, 'states'>, item: PlanItemFile) => stateOf(ctx, item) === 'todo';

/** Missed: counted, to do, due before today. */
export const isMissed = (ctx: ReplanContext, entry: Entry) => isCounted(entry.item) && isOpen(ctx, entry.item) && dueDay(ctx.plan, entry.week, entry.item.day) < ctx.today;

export const weekdayIndex = (day: Weekday) => WEEKDAYS.indexOf(day);
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** "30 min", "3.5 h". */
export const amount = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.round((minutes / 60) * 10) / 10} h`);
