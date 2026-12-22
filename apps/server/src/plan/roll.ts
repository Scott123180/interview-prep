import type { ItemPosition, PlanFile } from '@interview-prep/shared';
import { currentWeek, dueDay, type Entry, entriesOf, planOf, type ReplanContext } from './context.ts';
import { totalMinutes } from './enforce.ts';
import { place } from './place.ts';
import { missedEntries, slightLimit } from './schedule.ts';

/** The automatic roll forward of small slips (research R3, D-006, D-213). Pure; no AI. */

export interface RollMove {
  id: string;
  title: string;
  before: ItemPosition;
  after: ItemPosition;
}

const position = (e: Entry): ItemPosition => ({ id: e.item.id, week: e.week, day: e.item.day ?? null });

/** When only slightly behind, missed items not rolled before move to the first place with room; null when nothing moves. */
export function rollForward(ctx: ReplanContext): { plan: PlanFile; moves: RollMove[] } | null {
  if (currentWeek(ctx.plan, ctx.today) === null) return null;
  const missed = missedEntries(ctx);
  const minutes = totalMinutes(missed.map((e) => e.item));
  if (minutes === 0 || minutes > slightLimit(ctx.plan.weekly_minutes)) return null;
  const due = (e: Entry) => dueDay(ctx.plan, e.week, e.item.day);
  const pool = missed.filter((e) => !e.item.rolled).sort((a, b) => due(a).localeCompare(due(b)) || a.order - b.order);
  const all = entriesOf(ctx.plan);
  const placed = place(ctx, all, pool, { mode: 'keep' });
  const unplaced = new Set(placed.unplaced.map((e) => e.item.id));
  const moves = pool.filter((e) => !unplaced.has(e.item.id)).map((e) => ({ id: e.item.id, title: e.item.title, before: position(e), after: position(placed.entries.find((p) => p.item.id === e.item.id)!) }));
  const moved = new Set(moves.map((m) => m.id));
  if (moved.size === 0) return null;
  const entries = placed.entries.map((e) => (moved.has(e.item.id) ? { ...e, item: { ...e.item, rolled: true as const } } : e));
  return { plan: planOf(ctx.plan, entries), moves };
}
