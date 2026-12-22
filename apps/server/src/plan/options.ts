import { addDays, FOUNDATION, hoursText, PLAN_LIMITS, type PlanFile, type PlanItemFile, REPLAN_LIMITS, type ReplanInput, type ReplanOption, type Weekday, weekCapacity, weekRange } from '@interview-prep/shared';
import { currentWeek, dueDay, type Entry, entriesOf, isMissed, isOpen, planOf, plural, type ReplanContext } from './context.ts';
import { applyDrops, floorDrops, place, slotOf } from './place.ts';
import { shortDate } from './summaries.ts';
import { byPriority, deadlineOf, mustDoIds, valueOf } from './value.ts';

/**
 * The re-plan options (research R6, D-216). Each returns a proposal: the plan as it would be, a
 * reason per changed item and warnings; nothing is written here.
 */
export interface Proposal {
  option: ReplanOption;
  input: ReplanInput;
  summary: string;
  plan: PlanFile;
  /** Item id → why it was dropped, moved, kept or added. */
  notes: Map<string, string>;
  /** Must-do items kept. */
  kept: string[];
  warnings: string[];
}

const current = (ctx: ReplanContext) => currentWeek(ctx.plan, ctx.today) ?? 1;
/** Open work: missed items and to-do items of this week on. */
const openWork = (ctx: ReplanContext, entries: readonly Entry[]) => entries.filter((e) => isOpen(ctx, e.item) && (e.week >= current(ctx) || isMissed(ctx, e)));

export function dropReason(ctx: ReplanContext, entry: Entry): string {
  if (entry.item.kind === 'research-later') return 'research can wait';
  if (valueOf(ctx, entry).parts.readiness < 0) return `${ctx.categories.get(entry.item.category!) ?? entry.item.category} is already on track`;
  return 'lowest impact on your readiness';
}

const moveReason = (ctx: ReplanContext, from: Entry) => (from.week < current(ctx) || isMissed(ctx, from) ? 'missed; moved to free time' : `no room in week ${from.week}`);

function keepReason(ctx: ReplanContext, entry: Entry): string {
  const date = deadlineOf(ctx, entry)!;
  const round = ctx.plan.layers.find((l) => l.id === entry.item.layer)?.rounds.find((r) => r.date === date);
  return `must-do for ${ctx.names.get(entry.item.layer) ?? entry.item.layer}'s ${round?.name ?? 'round'} (${shortDate(date)})`;
}

/** Notes for entries that changed week (moved) between `before` and `after`. */
function moveNotes(ctx: ReplanContext, before: readonly Entry[], after: readonly Entry[], notes: Map<string, string>, why?: string) {
  const old = new Map(before.map((e) => [e.item.id, e]));
  for (const e of after) {
    const from = old.get(e.item.id);
    if (from && from.week !== e.week && !notes.has(e.item.id)) notes.set(e.item.id, why ?? moveReason(ctx, from));
  }
}

const stillText = (unplaced: readonly Entry[]) => `Still doesn't fit: ${unplaced.map((e) => `${e.item.title} (week ${e.week})`).join(', ')}.`;

/** Trim to essentials (FR-011): must-do first, then by value; no room → dropped; then the floor. */
export function trim(ctx: ReplanContext): Proposal {
  const all = entriesOf(ctx.plan);
  const pool = openWork(ctx, all);
  const mustDo = mustDoIds(ctx, pool);
  const ordered = byPriority(ctx, pool, mustDo);
  const must = ordered.filter((e) => mustDo.has(e.item.id));
  const rest = ordered.filter((e) => !mustDo.has(e.item.id));
  const restIds = new Set(rest.map((e) => e.item.id));
  const first = place(ctx, all.filter((e) => !restIds.has(e.item.id)), must, { mode: 'keep' });
  const second = place(ctx, first.entries, rest, { mode: 'drop' });
  const dropIds = new Set(second.dropped.map((e) => e.item.id));
  const floor = floorDrops(ctx, second.entries, new Set([...restIds].filter((id) => !dropIds.has(id))), mustDo);
  const notes = new Map<string, string>();
  second.dropped.forEach((e) => notes.set(e.item.id, dropReason(ctx, e)));
  floor.dropped.forEach((e) => notes.set(e.item.id, `keeps the foundation at ${ctx.plan.rules.foundation_floor}%`));
  must.forEach((e) => notes.set(e.item.id, keepReason(ctx, e)));
  moveNotes(ctx, all, floor.entries, notes);
  const dropped = second.dropped.length + floor.dropped.length;
  return {
    option: 'trim', input: { option: 'trim' }, plan: planOf(ctx.plan, applyDrops(floor.entries, [...second.dropped, ...floor.dropped], current(ctx))),
    summary: trimSummary(must.length, dropped, ctx.plan.weekly_minutes), notes, kept: must.map((e) => e.item.id),
    warnings: first.unplaced.length > 0 ? [`No practice day with room is left before the round for: ${first.unplaced.map((e) => e.item.title).join(', ')}.`] : [],
  };
}

function trimSummary(kept: number, dropped: number, weekly: number): string {
  if (dropped === 0) return 'Nothing to drop: everything left fits.';
  const drop = dropped === 1 ? 'drop 1 lower-impact item' : `drop ${dropped} lower-impact ones`;
  const lead = kept === 0 ? `${drop[0]!.toUpperCase()}${drop.slice(1)}` : `Keep ${plural(kept, 'must-do item')}, ${drop}`;
  return `${lead}. Still ${hoursText(weekly)}/week.`;
}

/** The plan with `extra` minutes added to `weeks` weeks from this one. */
function withExtra(ctx: ReplanContext, weeks: number, extra: number): PlanFile {
  const from = current(ctx);
  return { ...ctx.plan, weeks: ctx.plan.weeks.map((w, i) => (extra > 0 && i + 1 >= from && i + 1 < from + weeks ? { ...w, extra_minutes: Math.min((w.extra_minutes ?? 0) + extra, REPLAN_LIMITS.maxExtraHours * 60) } : w)) };
}

/** Add time (FR-012): the smallest half-hour step up to the maximum that places all open work; nothing dropped. */
export function addTime(ctx: ReplanContext, input: Pick<ReplanInput, 'extraHours' | 'weeks'>): Proposal {
  const maxHours = input.extraHours ?? REPLAN_LIMITS.defaultExtraHours;
  const left = ctx.plan.weeks.length - current(ctx) + 1;
  const weeks = Math.min(Math.max(input.weeks ?? REPLAN_LIMITS.defaultExtraWeeks, 1), left);
  const all = entriesOf(ctx.plan);
  const ordered = byPriority(ctx, openWork(ctx, all), mustDoIds(ctx, all));
  const attempt = (extra: number) => ({ extra, plan: withExtra(ctx, weeks, extra), placed: place(ctx, all, ordered, { mode: 'keep', plan: withExtra(ctx, weeks, extra) }) });
  let result = attempt(0);
  for (let extra = 0; result.placed.unplaced.length > 0 && extra < maxHours * 60;) result = attempt((extra += REPLAN_LIMITS.extraStep));
  const notes = new Map<string, string>();
  moveNotes(ctx, all, result.placed.entries, notes, result.extra > 0 ? 'fits in the added time' : undefined);
  const unplaced = result.placed.unplaced;
  const still = unplaced.length > 0 ? ` ${plural(unplaced.length, 'item')} still ${unplaced.length === 1 ? "doesn't" : "don't"} fit.` : ' Keeps everything.';
  return {
    option: 'add-time', input: { option: 'add-time', extraHours: maxHours, weeks }, plan: planOf(result.plan, result.placed.entries), notes, kept: [],
    summary: result.extra === 0 && unplaced.length === 0 ? 'Everything fits without extra time.' : `+${hoursText(result.extra)}/week for ${plural(weeks, 'week')}.${still}`,
    warnings: unplaced.length > 0 ? [stillText(unplaced)] : [],
  };
}

/** The overlay whose next round is furthest away (undated furthest); ties go to the later layer. */
function defaultRole(ctx: ReplanContext): string | undefined {
  const next = (id: string) => ctx.plan.layers.find((l) => l.id === id)!.rounds.map((r) => r.date).filter((d) => d >= ctx.today).sort()[0] ?? '9999-12-31';
  return ctx.plan.layers.filter((l) => l.id !== FOUNDATION).map((l) => l.id).reverse().sort((a, b) => next(b).localeCompare(next(a)))[0];
}

/** Narrow focus (FR-013): a role's open items set aside except those due before its round in the next 14 days; null without a role. */
export function narrow(ctx: ReplanContext, input: Pick<ReplanInput, 'role'>): Proposal | null {
  const role = input.role ?? defaultRole(ctx);
  if (role === undefined) return null;
  const all = entriesOf(ctx.plan);
  const pool = openWork(ctx, all);
  const near = nearestRoundOf(ctx, role);
  const aside = pool.filter((e) => e.item.layer === role && e.item.also.length === 0 && !(near !== null && deadlineOf(ctx, e) === near.date));
  const asideIds = new Set(aside.map((e) => e.item.id));
  const placed = place(ctx, all.filter((e) => !asideIds.has(e.item.id)), byPriority(ctx, pool.filter((e) => !asideIds.has(e.item.id)), new Set()), { mode: 'keep' });
  const name = ctx.names.get(role) ?? role;
  const notes = new Map(aside.map((e) => [e.item.id, `${name} is set aside`]));
  moveNotes(ctx, all, placed.entries, notes);
  const keptItems = pool.filter((e) => e.item.layer === role && !asideIds.has(e.item.id) && e.item.also.length === 0);
  const others = ctx.plan.layers.filter((l) => l.id !== role).map((l) => ctx.names.get(l.id) ?? l.id);
  const tail = keptItems.length > 0 && near ? `${name} keeps ${plural(keptItems.length, 'item')} before its ${near.name}.` : `${name} is set aside.`;
  return {
    option: 'narrow', input: { option: 'narrow', role }, plan: planOf(ctx.plan, applyDrops(placed.entries, aside, current(ctx))), notes, kept: [],
    summary: `${others.join(' and ')} only; ${tail}`, warnings: placed.unplaced.length > 0 ? [stillText(placed.unplaced)] : [],
  };
}

/** A layer's next round from today if it is within 14 days. */
function nearestRoundOf(ctx: ReplanContext, layerId: string): { name: string; date: string } | null {
  const round = ctx.plan.layers.find((l) => l.id === layerId)?.rounds.filter((r) => r.date >= ctx.today).sort((a, b) => a.date.localeCompare(b.date))[0];
  return round && round.date <= addDays(ctx.today, REPLAN_LIMITS.watchDays) ? round : null;
}

const withDay = (e: Entry, day: Weekday | undefined): PlanItemFile => {
  const { day: _old, ...rest } = e.item;
  return day === undefined ? rest : { ...rest, day };
};

/** A missed interview-tied item goes to this week's next practice day when that is before its round. */
function toThisWeek(ctx: ReplanContext, e: Entry, deadline: string | null): Entry {
  const now = current(ctx);
  const slot = slotOf(ctx, ctx.plan, e.item, now);
  if (!slot || (deadline !== null && dueDay(ctx.plan, now, slot.day) >= deadline)) return e;
  return { ...e, week: now, item: withDay(e, slot.day) };
}

/** Where one open entry goes in a pause: a week later when soft, else it stays (tied) or cannot move (the 12-week end). */
function pauseOne(ctx: ReplanContext, grown: PlanFile, e: Entry): { entry: Entry; kind: 'moved' | 'tied' | 'stays' } {
  const target = Math.max(e.week, current(ctx)) + 1;
  if (target > grown.weeks.length) return { entry: e, kind: 'stays' };
  const deadline = deadlineOf(ctx, e);
  const slot = slotOf(ctx, grown, e.item, target);
  const soft = e.item.round === undefined && slot !== null && (deadline === null || dueDay(grown, target, slot.day) < deadline);
  if (soft) return { entry: { ...e, week: target, item: withDay(e, slot.day) }, kind: 'moved' };
  return { entry: isMissed(ctx, e) ? toThisWeek(ctx, e, deadline) : e, kind: 'tied' };
}

/** Pause for a week (FR-014): soft open items move a week later and the plan grows a week; interview-tied items stay. */
export function pause(ctx: ReplanContext): Proposal {
  const all = entriesOf(ctx.plan);
  const weeks = Math.min(ctx.plan.weeks.length + 1, PLAN_LIMITS.weeks);
  const grown = planOf(ctx.plan, all, weeks);
  const open = new Set(openWork(ctx, all).map((e) => e.item.id));
  const results = all.map((e) => (open.has(e.item.id) ? pauseOne(ctx, grown, e) : { entry: e, kind: 'stays' as const }));
  const moved = results.filter((r) => r.kind === 'moved');
  const tied = results.filter((r) => r.kind === 'tied').length;
  return {
    option: 'pause', input: { option: 'pause' }, plan: planOf(ctx.plan, results.map((r) => r.entry), weeks), kept: [], warnings: [],
    notes: new Map(moved.map((r) => [r.entry.item.id, 'paused a week'])),
    summary: `Move ${plural(moved.length, 'item')} a week later; ${tied} tied to interviews stay. The plan ends ${shortDate(weekRange(ctx.plan.start, weeks).end)}.`,
  };
}

/** A week's to-do items by priority: what fits the week stays (dropped below `mode` decides the rest). */
function weekPlace(ctx: ReplanContext, week: number) {
  const all = entriesOf(ctx.plan);
  const pool = all.filter((e) => e.week === week && isOpen(ctx, e.item));
  const mustDo = mustDoIds(ctx, pool);
  const ordered = byPriority(ctx, pool, mustDo);
  const only = { start: () => week, last: () => week };
  // Must-do items stay in the week even without room (FR-023); the rest fit by value or leave.
  const must = place(ctx, all.filter((e) => !pool.includes(e) || mustDo.has(e.item.id)), ordered.filter((e) => mustDo.has(e.item.id)), { mode: 'keep', ...only });
  const inWeek = place(ctx, must.entries, ordered.filter((e) => !mustDo.has(e.item.id)), { mode: 'drop', ...only });
  return { all, mustDo, pool, inWeek };
}

const fitText = (ctx: ReplanContext, week: number) => hoursText(weekCapacity(ctx.plan, week - 1));

/** Fit to N h, trim (FR-022): the week's lowest-value items leave; must-do items stay. */
export function weekTrim(ctx: ReplanContext, week: number): Proposal {
  const { all, mustDo, pool, inWeek } = weekPlace(ctx, week);
  const placed = new Set(pool.filter((e) => !inWeek.dropped.includes(e)).map((e) => e.item.id));
  const floor = floorDrops(ctx, inWeek.entries, placed, mustDo);
  const dropped = [...inWeek.dropped, ...floor.dropped];
  const notes = new Map(dropped.map((e) => [e.item.id, dropReason(ctx, e)]));
  moveNotes(ctx, all, floor.entries, notes);
  return {
    option: 'week-trim', input: { option: 'week-trim', week }, plan: planOf(ctx.plan, applyDrops(floor.entries, dropped, current(ctx))), notes, kept: [...mustDo], warnings: [],
    summary: dropped.length === 0 ? `Week ${week} already fits ${fitText(ctx, week)}.` : `Drop ${plural(dropped.length, 'item')} to fit ${fitText(ctx, week)}.`,
  };
}

/** Fit to N h, move (FR-022): the week's lowest-value items go to later weeks with room; what has none stays. */
export function weekMove(ctx: ReplanContext, week: number): Proposal {
  const { all, inWeek } = weekPlace(ctx, week);
  const later = place(ctx, inWeek.entries, inWeek.dropped, { mode: 'keep', start: () => week + 1 });
  const notes = new Map<string, string>();
  moveNotes(ctx, all, later.entries, notes);
  const moved = inWeek.dropped.length - later.unplaced.length;
  return {
    option: 'week-move', input: { option: 'week-move', week }, plan: planOf(ctx.plan, later.entries), notes, kept: [],
    summary: moved === 0 && later.unplaced.length === 0 ? `Week ${week} already fits ${fitText(ctx, week)}.` : `Move ${plural(moved, 'item')} to later weeks.`,
    warnings: later.unplaced.length > 0 ? [stillText(later.unplaced)] : [],
  };
}
