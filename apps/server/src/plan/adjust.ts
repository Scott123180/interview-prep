import { FOUNDATION, type ItemPosition, type LayerFile, type PlanFile, weekOf } from '@interview-prep/shared';
import { placeItems, positionsOf } from './patches.ts';

/** A role's rounds as they are now: name and date (null when undated). */
export type RoleRounds = ReadonlyMap<string, readonly { name: string; date: string | null }[]>;

export interface RoundShift {
  layer: string;
  name: string;
  from: string;
  to: string;
  before: ItemPosition[];
  after: ItemPosition[];
}

const clamp = (n: number, max: number) => Math.min(Math.max(n, 1), max);

/** The anchors a layer should remember now: changed dates updated, newly dated keyed rounds added. */
function anchorsOf(plan: PlanFile, layer: LayerFile, current: readonly { name: string; date: string | null }[]): LayerFile['rounds'] {
  const keyed = new Set(plan.weeks.flatMap((w) => w.items.filter((i) => i.layer === layer.id && i.round).map((i) => i.round!)));
  const known = layer.rounds.map((a) => ({ name: a.name, date: current.find((r) => r.name === a.name)?.date ?? a.date }));
  const added = current.filter((r) => r.date && keyed.has(r.name) && !known.some((a) => a.name === r.name)).map((r) => ({ name: r.name, date: r.date! }));
  return [...known, ...added];
}

function shiftOf(plan: PlanFile, layer: string, name: string, from: string, to: string): RoundShift | null {
  const delta = weekOf(plan.start, to) - weekOf(plan.start, from);
  const ids = plan.weeks.flatMap((w) => w.items.filter((i) => i.layer === layer && i.round === name).map((i) => i.id));
  const before = positionsOf(plan, ids);
  const after = before.map((p) => ({ ...p, week: clamp(p.week + delta, plan.weeks.length) }));
  return after.some((p, i) => p.week !== before[i]!.week) ? { layer, name, from, to, before, after } : null;
}

/**
 * Follow moved round dates (research R6, D-179): items keyed to a round whose date changed move by
 * the difference in plan weeks, clamped to the plan; the new dates are remembered either way.
 */
export function reconcileRounds(plan: PlanFile, roles: RoleRounds): { plan: PlanFile; shifts: RoundShift[]; changed: boolean } {
  const shifts: RoundShift[] = [];
  const layers = plan.layers.map((layer) => {
    const current = roles.get(layer.id);
    if (layer.id === FOUNDATION || !current) return layer;
    for (const anchor of layer.rounds) {
      const to = current.find((r) => r.name === anchor.name)?.date;
      const shift = to && to !== anchor.date ? shiftOf(plan, layer.id, anchor.name, anchor.date, to) : null;
      if (shift) shifts.push(shift);
    }
    return { ...layer, rounds: anchorsOf(plan, layer, current) };
  });
  const changed = shifts.length > 0 || layers.some((l, i) => JSON.stringify(l.rounds) !== JSON.stringify(plan.layers[i]!.rounds));
  if (!changed) return { plan, shifts, changed };
  return { plan: placeItems({ ...plan, layers }, shifts.flatMap((s) => s.after)), shifts, changed };
}
