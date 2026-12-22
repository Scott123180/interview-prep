import type { ItemPosition, Patch, PlanFile, PlanItemFile } from '@interview-prep/shared';
import { isDeepStrictEqual } from 'node:util';

/** Change-log patches and the undo rule (research R5, D-178). Pure. */

function locate(plan: PlanFile): Map<string, { week: number; item: PlanItemFile }> {
  return new Map(plan.weeks.flatMap((w, i) => w.items.map((item) => [item.id, { week: i + 1, item }] as const)));
}

export function positionsOf(plan: PlanFile, ids: readonly string[]): ItemPosition[] {
  const where = locate(plan);
  return ids.flatMap((id) => {
    const found = where.get(id);
    return found ? [{ id, week: found.week, day: found.item.day ?? null }] : [];
  });
}

/** Each named item at its week (appended when it changes week) and day. */
export function placeItems(plan: PlanFile, positions: readonly ItemPosition[]): PlanFile {
  const target = new Map(positions.map((p) => [p.id, p]));
  const withDay = (item: PlanItemFile, p: ItemPosition): PlanItemFile => {
    const { day: _day, ...rest } = item;
    return p.day === null ? rest : { ...rest, day: p.day };
  };
  const weeks = plan.weeks.map((w) => ({ ...w, items: [...w.items] }));
  plan.weeks.forEach((week, index) => {
    for (const item of week.items) {
      const p = target.get(item.id);
      if (!p) continue;
      const here = weeks[index]!;
      if (p.week === index + 1 || !weeks[p.week - 1]) here.items = here.items.map((i) => (i.id === item.id ? withDay(i, p) : i));
      else {
        here.items = here.items.filter((i) => i.id !== item.id);
        weeks[p.week - 1]!.items.push(withDay(item, p));
      }
    }
  });
  return { ...plan, weeks };
}

/** The plan still holds what `patch` set: same build, same rules, items where it put them. */
export function matchesPatch(plan: PlanFile | null, patch: Patch): boolean {
  if (plan === null) return false;
  if (patch.generated !== undefined && plan.generated !== patch.generated) return false;
  if (patch.rules !== undefined && !isDeepStrictEqual(plan.rules, patch.rules)) return false;
  return isDeepStrictEqual(positionsOf(plan, (patch.items ?? []).map((p) => p.id)), patch.items ?? []);
}

/** `patch` applied to the plan; a `plan` key replaces it whole (null removes it). */
export function applyPatch(plan: PlanFile | null, patch: Patch): PlanFile | null {
  if (patch.plan !== undefined) return patch.plan;
  if (plan === null) return null;
  const ruled = patch.rules ? { ...plan, rules: patch.rules } : plan;
  return patch.items ? placeItems(ruled, patch.items) : ruled;
}
