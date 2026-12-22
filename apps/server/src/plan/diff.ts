import { type DiffEntry, type DiffTarget, type DiffWeek, FOUNDATION, type PlanFile, type PlanItemFile, type ReplanPreview, weekCapacity } from '@interview-prep/shared';
import { currentWeek, type Entry, entriesOf, type ReplanContext, stateOf } from './context.ts';
import { countsTowardFoundation, totalMinutes as totalMinutesOf, weekFlags } from './enforce.ts';
import type { Proposal } from './options.ts';

/** What a diff needs of a proposal: a re-plan option's or the coach's (015). */
export type DiffInput = Pick<Proposal, 'plan' | 'notes' | 'kept' | 'warnings'>;

/** A proposal against the plan it was made from (research R8): what changes, hours per week, readiness practice. Pure. */

export type PlanDiff = Pick<ReplanPreview, 'changes' | 'weeks' | 'readiness' | 'warnings'>;

const KIND_ORDER: readonly DiffEntry['kind'][] = ['drop', 'keep', 'move', 'add'];
const skipped = (item: PlanItemFile) => item.status === 'skipped';

function changesOf(ctx: ReplanContext, proposal: DiffInput): DiffEntry[] {
  const before = new Map(entriesOf(ctx.plan).map((e) => [e.item.id, e]));
  const after = new Map(entriesOf(proposal.plan).map((e) => [e.item.id, e]));
  const kept = new Set(proposal.kept);
  const entry = (kind: DiffEntry['kind'], e: Entry, from: number | null, to: number | null, fallback: string): DiffEntry => ({
    kind, id: e.item.id, title: e.item.title, layerName: ctx.names.get(e.item.layer) ?? e.item.layer, fromWeek: from, toWeek: to, reason: proposal.notes.get(e.item.id) ?? fallback,
  });
  const changes: DiffEntry[] = [];
  for (const [id, b] of before) {
    const a = after.get(id);
    if (!a || (skipped(a.item) && !skipped(b.item))) changes.push(entry('drop', b, b.week, null, 'dropped'));
    else if (a.week !== b.week) changes.push(entry('move', b, b.week, a.week, `week ${b.week} → week ${a.week}`));
    else if (kept.has(id)) changes.push(entry('keep', b, b.week, a.week, 'must-do'));
  }
  for (const [id, a] of after) if (!before.has(id)) changes.push(entry('add', a, null, a.week, a.item.reason));
  return changes.sort((x, y) => KIND_ORDER.indexOf(x.kind) - KIND_ORDER.indexOf(y.kind));
}

function weeksOf(ctx: ReplanContext, after: PlanFile): DiffWeek[] {
  const from = currentWeek(ctx.plan, ctx.today) ?? 1;
  const last = Math.max(ctx.plan.weeks.length, after.weeks.length);
  const side = (plan: PlanFile, n: number) => (plan.weeks[n - 1] ? { planned: totalMinutesOf(plan.weeks[n - 1]!.items), available: weekCapacity(plan, n - 1) } : { planned: 0, available: 0 });
  return Array.from({ length: Math.max(last - from + 1, 0) }, (_, i) => {
    const b = side(ctx.plan, from + i);
    const a = side(after, from + i);
    return { number: from + i, plannedBefore: b.planned, plannedAfter: a.planned, availableBefore: b.available, availableAfter: a.available };
  });
}

/** To-do minutes toward each readiness target: its category, counting toward its layer, its round or none. */
function readinessOf(ctx: ReplanContext, after: PlanFile): DiffTarget[] {
  const toward = (plan: PlanFile, t: PlanFile['readiness'][number]) => plan.weeks.flatMap((w) => w.items).filter((i) =>
    stateOf(ctx, i) === 'todo' && i.category === t.category && (t.layer === FOUNDATION ? countsTowardFoundation(i) : i.layer === t.layer || i.also.includes(t.layer)) && (t.round === undefined || i.round === undefined || i.round === t.round));
  return after.readiness.map((t) => ({
    layerName: ctx.names.get(t.layer) ?? t.layer, round: t.round ?? null, categoryName: ctx.categories.get(t.category) ?? t.category,
    label: ctx.readiness.find((r) => r.layer === t.layer && r.round === (t.round ?? null) && r.category === t.category)?.label ?? 'not-measured',
    minutesBefore: totalMinutesOf(toward(ctx.plan, t)), minutesAfter: totalMinutesOf(toward(after, t)),
  }));
}

export function diffOf(ctx: ReplanContext, proposal: DiffInput): PlanDiff {
  const from = currentWeek(ctx.plan, ctx.today) ?? 1;
  const readiness = readinessOf(ctx, proposal.plan);
  const flags = proposal.plan.weeks.flatMap((w, i) => (i + 1 < from ? [] : weekFlags(w.items, proposal.plan.rules, weekCapacity(proposal.plan, i)).map((f) => `Week ${i + 1}: ${f.message}`)));
  const empty = readiness.filter((r) => r.minutesBefore > 0 && r.minutesAfter === 0).map((r) => `No practice left for ${[r.layerName, r.round, r.categoryName].filter(Boolean).join(' · ')}.`);
  return { changes: changesOf(ctx, proposal), weeks: weeksOf(ctx, proposal.plan), readiness, warnings: [...proposal.warnings, ...flags, ...empty] };
}
