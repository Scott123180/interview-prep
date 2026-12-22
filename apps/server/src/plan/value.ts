import { addDays, FOUNDATION, type PlanItemFile, READINESS_CONCERN, type ReadinessLabel, REPLAN_LIMITS } from '@interview-prep/shared';
import { dueDay, type Entry, isOpen, type ReplanContext } from './context.ts';

/** Deadlines, value and must-do items for re-planning (research R4, D-214). Pure. */

const KIND: Readonly<Record<PlanItemFile['kind'], number>> = { mock: 3, drill: 2, story: 2, review: 1, 'research-later': 0 };
const READINESS: Readonly<Record<ReadinessLabel, number>> = { 'needs-work': 2, almost: 1, 'not-measured': 1, 'on-track': -1 };

export interface Value {
  total: number;
  parts: { kind: number; round: number; readiness: number; shared: number };
}

const layersOf = (item: PlanItemFile) => [item.layer, ...item.also];

/** The next anchor date of an overlay from today on, or null. */
function nextAnchor(ctx: ReplanContext, layerId: string): string | null {
  const layer = ctx.plan.layers.find((l) => l.id === layerId);
  return layer?.rounds.map((r) => r.date).filter((d) => d >= ctx.today).sort()[0] ?? null;
}

/** The day an item must come before: its keyed round, or its overlay's next round when it was planned before it. */
export function deadlineOf(ctx: ReplanContext, entry: Entry): string | null {
  const { item } = entry;
  if (item.layer === FOUNDATION) return null;
  if (item.round !== undefined) return ctx.plan.layers.find((l) => l.id === item.layer)?.rounds.find((r) => r.name === item.round)?.date ?? null;
  const next = nextAnchor(ctx, item.layer);
  return next !== null && dueDay(ctx.plan, entry.week, item.day) < next ? next : null;
}

/** +3 when the item must come before a round within 14 days, +1 within 28 (its deadline, D-214). */
function roundPart(ctx: ReplanContext, entry: Entry): number {
  const deadline = deadlineOf(ctx, entry);
  if (deadline === null || deadline < ctx.today) return 0;
  if (deadline <= addDays(ctx.today, REPLAN_LIMITS.watchDays)) return 3;
  return deadline <= addDays(ctx.today, REPLAN_LIMITS.nearDays) ? 1 : 0;
}

/** The weakest readiness label of the plan's targets for the item's category in the layers it counts toward. */
export function weakestLabel(ctx: ReplanContext, item: PlanItemFile): ReadinessLabel | null {
  if (item.category === undefined) return null;
  const labels = ctx.readiness.filter((t) => t.category === item.category && layersOf(item).includes(t.layer)).map((t) => t.label);
  return READINESS_CONCERN.find((l) => labels.includes(l)) ?? null;
}

export function valueOf(ctx: ReplanContext, entry: Entry): Value {
  const { item } = entry;
  const label = weakestLabel(ctx, item);
  const parts = { kind: KIND[item.kind], round: roundPart(ctx, entry), readiness: label ? READINESS[label] : 0, shared: item.also.length > 0 ? 1 : 0 };
  return { total: parts.kind + parts.round + parts.readiness + parts.shared, parts };
}

/** The nearest dated round from today on and the overlays it belongs to. */
export function nearestRound(ctx: ReplanContext): { date: string; layers: Set<string> } | null {
  const next = ctx.plan.layers.filter((l) => l.id !== FOUNDATION).map((l) => ({ id: l.id, date: nextAnchor(ctx, l.id) })).filter((x) => x.date !== null);
  const date = next.map((x) => x.date!).sort()[0];
  return date === undefined ? null : { date, layers: new Set(next.filter((x) => x.date === date).map((x) => x.id)) };
}

/** To-do items of the nearest round's overlay that must come before it: never dropped by a trim. */
export function mustDoIds(ctx: ReplanContext, entries: readonly Entry[]): Set<string> {
  const nearest = nearestRound(ctx);
  if (!nearest) return new Set();
  return new Set(entries.filter((e) => isOpen(ctx, e.item) && nearest.layers.has(e.item.layer) && deadlineOf(ctx, e) === nearest.date).map((e) => e.item.id));
}

/** Must-do first, then by value, then plan order. */
export function byPriority(ctx: ReplanContext, entries: readonly Entry[], mustDo: ReadonlySet<string>): Entry[] {
  const value = new Map(entries.map((e) => [e.item.id, valueOf(ctx, e).total]));
  const must = (e: Entry) => (mustDo.has(e.item.id) ? 1 : 0);
  return [...entries].sort((a, b) => must(b) - must(a) || value.get(b.item.id)! - value.get(a.item.id)! || a.order - b.order);
}
