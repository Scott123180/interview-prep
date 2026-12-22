import { type CoachChange, type CoachProposalBlock, hoursText, type PlanFile, type PlanItemFile, weekCapacity } from '@interview-prep/shared';
import { currentWeek, type Entry, entriesOf, planOf, type ReplanContext, stateOf } from './context.ts';
import { trimIncoming } from './enforce.ts';
import type { Proposal } from './options.ts';
import { slotOf } from './place.ts';

/**
 * A coach proposal (015, research R4, D-227): the coach's changes checked against the plan, applied,
 * and 012's rules enforced on the weeks they touch. Pure; nothing is written here.
 */

export type CoachDraft = Pick<Proposal, 'summary' | 'plan' | 'notes' | 'kept' | 'warnings'>;
export interface CoachCheck {
  proposal: CoachDraft | null;
  warnings: string[];
  problem: string | null;
}

interface Draft {
  ctx: ReplanContext;
  now: number;
  entries: Entry[];
  /** Week number → extra minutes (undefined = none). */
  extra: Map<number, number | undefined>;
  notes: Map<string, string>;
  /** Incoming item id → where it was before (null when added). */
  incoming: Map<string, Entry | null>;
  touched: Set<number>;
  warnings: string[];
  nextId: number;
  nextOrder: number;
  applied: number;
}

const MAX_EXTRA_MINUTES = 1200;
const leftOut = (d: Draft, why: string) => d.warnings.push(`Left out: ${why}`);
const quoted = (item: PlanItemFile) => `“${item.title}”`;

function weekOk(d: Draft, week: number): boolean {
  if (week >= d.now && week <= d.ctx.plan.weeks.length) return true;
  leftOut(d, `week ${week} is not this week or later.`);
  return false;
}

/** The entry of a to-do item, or null after a warning. */
function openEntry(d: Draft, id: string): Entry | null {
  const entry = d.entries.find((e) => e.item.id === id);
  if (!entry) leftOut(d, `there is no item ${id} in your plan.`);
  else if (stateOf(d.ctx, entry.item) !== 'todo') leftOut(d, `${quoted(entry.item)} is already ${stateOf(d.ctx, entry.item) === 'done' ? 'done' : 'skipped'}.`);
  else return entry;
  return null;
}

function applyDrop(d: Draft, change: Extract<CoachChange, { op: 'drop' }>): void {
  const entry = openEntry(d, change.item);
  if (!entry) return;
  d.entries = d.entries.filter((e) => e !== entry);
  // A missed item of an earlier week stays visible as skipped (014's applyDrops rule).
  if (entry.week < d.now) d.entries.push({ ...entry, item: { ...entry.item, status: 'skipped' } });
  d.notes.set(entry.item.id, change.reason || 'the coach proposes dropping it');
  d.applied += 1;
}

const withDay = (item: PlanItemFile, day: PlanItemFile['day']): PlanItemFile => {
  const { day: _old, ...rest } = item;
  return day === undefined ? rest : { ...rest, day };
};

/** The item placed in `week` on the day it asks for (a practice day still to come), or null after a warning. */
function placed(d: Draft, item: PlanItemFile, week: number): PlanItemFile | null {
  const slot = slotOf(d.ctx, d.ctx.plan, item, week);
  if (slot) return withDay(item, slot.day);
  leftOut(d, `no practice day is left in week ${week} for ${quoted(item)}.`);
  return null;
}

function applyMove(d: Draft, change: Extract<CoachChange, { op: 'move' }>): void {
  const entry = openEntry(d, change.item);
  if (!entry || !weekOk(d, change.week)) return;
  const item = placed(d, withDay(entry.item, change.day ?? entry.item.day), change.week);
  if (!item) return;
  if (change.week === entry.week && item.day === entry.item.day) return void leftOut(d, `${quoted(item)} is already there.`);
  d.entries = d.entries.map((e) => (e === entry ? { ...e, week: change.week, item } : e));
  // A second move of the same item keeps where it was in the plan, so a rule check puts it back there.
  if (!d.incoming.has(item.id)) d.incoming.set(item.id, entry);
  d.touched.add(change.week);
  d.notes.set(item.id, change.reason || `moved to week ${change.week}`);
  d.applied += 1;
}

function addProblem(d: Draft, change: Extract<CoachChange, { op: 'add' }>): string | null {
  if (!d.ctx.plan.layers.some((l) => l.id === change.layer)) return `“${change.layer}” is not a layer of your plan.`;
  if (change.category !== undefined && !d.ctx.categories.has(change.category)) return `“${change.category}” is not a category of your question bank.`;
  return null;
}

function applyAdd(d: Draft, change: Extract<CoachChange, { op: 'add' }>): void {
  if (!weekOk(d, change.week)) return;
  const problem = addProblem(d, change);
  if (problem) return void leftOut(d, problem);
  const base: PlanItemFile = {
    id: `i${(d.nextId += 1)}`, title: change.title, layer: change.layer, also: [], kind: change.kind, minutes: change.minutes, reason: change.reason || 'Proposed by the coach.',
    ...(change.category ? { category: change.category } : {}), ...(change.day ? { day: change.day } : {}),
  };
  const item = placed(d, base, change.week);
  if (!item) return;
  d.entries.push({ item, week: change.week, order: (d.nextOrder += 1) });
  d.incoming.set(item.id, null);
  d.touched.add(change.week);
  d.notes.set(item.id, item.reason);
  d.applied += 1;
}

function applyHours(d: Draft, change: Extract<CoachChange, { op: 'hours' }>): void {
  if (!weekOk(d, change.week)) return;
  const weekly = d.ctx.plan.weekly_minutes;
  const extra = change.hours * 60 - weekly;
  if (extra > MAX_EXTRA_MINUTES) return void leftOut(d, `week ${change.week} can have at most ${hoursText(weekly + MAX_EXTRA_MINUTES)}.`);
  if (extra === (d.ctx.plan.weeks[change.week - 1]!.extra_minutes ?? 0)) return void leftOut(d, `week ${change.week} already has ${hoursText(weekly + extra)}.`);
  d.extra.set(change.week, extra === 0 ? undefined : extra);
  d.touched.add(change.week);
  d.applied += 1;
}

function withExtras(plan: PlanFile, extra: ReadonlyMap<number, number | undefined>): PlanFile {
  return {
    ...plan,
    weeks: plan.weeks.map((w, i) => {
      if (!extra.has(i + 1)) return w;
      const { extra_minutes: _old, ...rest } = w;
      const minutes = extra.get(i + 1);
      return minutes === undefined ? rest : { ...rest, extra_minutes: minutes };
    }),
  };
}

/** 012's rules on the touched weeks: incoming items that break them go back (moved) or are not added. */
function enforce(d: Draft): void {
  const plan = withExtras(d.ctx.plan, d.extra);
  for (const week of [...d.touched].sort((a, b) => a - b)) {
    const items = d.entries.filter((e) => e.week === week).sort((a, b) => a.order - b.order).map((e) => e.item);
    const { dropped } = trimIncoming(items, new Set(d.incoming.keys()), plan.rules, weekCapacity(plan, week - 1));
    for (const { item, why } of dropped) {
      const before = d.incoming.get(item.id);
      d.entries = d.entries.filter((e) => e.item.id !== item.id);
      if (before) d.entries.push(before);
      d.warnings.push(before ? `Not moved: ${quoted(item)} stays in week ${before.week} (${why} in week ${week}).` : `Not added: ${quoted(item)} (${why} in week ${week}).`);
      d.notes.delete(item.id);
      d.applied -= 1;
    }
  }
}

const APPLY: { [K in CoachChange['op']]: (d: Draft, change: Extract<CoachChange, { op: K }>) => void } = { drop: applyDrop, move: applyMove, add: applyAdd, hours: applyHours };

function draftOf(ctx: ReplanContext, now: number): Draft {
  const entries = entriesOf(ctx.plan);
  const nextId = Math.max(0, ...entries.map((e) => Number(e.item.id.slice(1)) || 0));
  return { ctx, now, entries, extra: new Map(), notes: new Map(), incoming: new Map(), touched: new Set(), warnings: [], nextId, nextOrder: entries.length, applied: 0 };
}

/** The coach's block as a proposal on `ctx`'s plan, or null with the problem. */
export function coachProposal(ctx: ReplanContext, block: CoachProposalBlock): CoachCheck {
  const now = currentWeek(ctx.plan, ctx.today);
  if (now === null) return { proposal: null, warnings: [], problem: 'Your plan has ended, so it cannot be changed. Build a new one in Getting started.' };
  const d = draftOf(ctx, now);
  for (const change of block.changes) (APPLY[change.op] as (d: Draft, c: CoachChange) => void)(d, change);
  enforce(d);
  if (d.applied <= 0) return { proposal: null, warnings: d.warnings, problem: `None of the coach’s changes fit your plan: ${d.warnings.join(' ')}`.trim() };
  const plan = planOf(withExtras(ctx.plan, d.extra), d.entries);
  return { proposal: { summary: block.summary, plan, notes: d.notes, kept: [], warnings: d.warnings }, warnings: d.warnings, problem: null };
}
