import { createHash } from 'node:crypto';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import {
  type AiUsedInfo,
  type CatchUpView,
  type ChangeLine,
  type CoachPreview,
  type CoachProposalBlock,
  FOUNDATION,
  hoursText,
  type OptionView,
  type PlanFile,
  PlanFileSchema,
  planFileProblem,
  type PlanView,
  REPLAN_LABELS,
  type ReplanApply,
  type ReplanInput,
  type ReplanOption,
  type ReplanPreview,
} from '@interview-prep/shared';
import { BankError } from '../questionBank/index.ts';
import { type CoachDraft, coachProposal } from './coach.ts';
import { currentWeek, type ReplanContext } from './context.ts';
import { type DiffInput, diffOf, type PlanDiff } from './diff.ts';
import { PROPOSAL_FILE } from './files.ts';
import { addTime, narrow, pause, type Proposal, trim, weekMove, weekTrim } from './options.ts';
import { scheduleOf } from './schedule.ts';

/**
 * Catch-up, preview and apply (specs/014-replan research R8, D-218). The plan service hands in its
 * queue, its read of the current plan and its writers; this part adds no file of its own except
 * the rebuild proposal.
 */
export interface ReplanCore<State extends { dir: string; plan: PlanFile | null }> {
  queue: <T>(task: () => Promise<T>) => Promise<T>;
  folder: () => string | undefined;
  writableFolder: () => Promise<string>;
  current: (dir: string) => Promise<State>;
  viewOf: (state: State) => Promise<PlanView>;
  contextOf: (state: State & { plan: PlanFile }) => Promise<ReplanContext>;
  savePlan: (dir: string, plan: PlanFile) => Promise<void>;
  /** Appends a change line and answers its id. */
  append: (dir: string, line: Omit<ChangeLine, 'id'>) => Promise<string>;
  iso: () => string;
  today: () => string;
  planner: () => Promise<AiUsedInfo>;
  rebuild: {
    make: (ctx: ReplanContext, dir: string, basis: string) => Promise<Proposal>;
    saved: (dir: string) => Promise<{ basis: string; proposal: Proposal } | null>;
  };
}

/** A coach proposal checked against the plan (015): its preview, or why it cannot be applied. */
export type CoachPlanCheck = { state: 'ok'; preview: CoachPreview; warnings: string[] } | { state: 'invalid'; problem: string; warnings: string[] } | { state: 'no-plan' };
export const COACH_PREVIEW_LABEL = 'The coach’s change';

const OPTIONS: readonly ReplanOption[] = ['trim', 'add-time', 'narrow', 'pause'];
const WEEK_OPTIONS: readonly ReplanOption[] = ['week-trim', 'week-move'];

/** 16 hex of the plan, its item states and the day: a preview applies only to the plan it was made from. */
export function basisOf(ctx: ReplanContext): string {
  const text = JSON.stringify([ctx.plan, [...ctx.states].sort(([a], [b]) => a.localeCompare(b)), ctx.today]);
  return createHash('sha256').update(text).digest('hex').slice(0, 16);
}

const invalid = (field: string, message: string) => new BankError('validation_failed', message, 422, [{ field, message }]);
const stale = () => new BankError('stale', 'Your plan changed since this preview. Look at the new preview before you apply.', 409);
const noPlan = () => new BankError('not_found', 'There is no plan yet. Build one in Getting started.', 404);

/** The week a week option is for: this week or later. */
function checkWeek(ctx: ReplanContext, week: number | undefined): number {
  const now = currentWeek(ctx.plan, ctx.today);
  if (week === undefined || now === null || week < now || week > ctx.plan.weeks.length) throw invalid('week', 'Pick this week or a later week of the plan.');
  return week;
}

/** A deterministic option's proposal, or null when it is not offered (Narrow focus without a role). */
export function proposalFor(ctx: ReplanContext, input: ReplanInput): Proposal | null {
  switch (input.option) {
    case 'trim': return trim(ctx);
    case 'add-time': return addTime(ctx, input);
    case 'pause': return pause(ctx);
    case 'week-trim': return weekTrim(ctx, checkWeek(ctx, input.week));
    case 'week-move': return weekMove(ctx, checkWeek(ctx, input.week));
    case 'narrow':
      if (input.role !== undefined && !ctx.plan.layers.some((l) => l.id === input.role && l.id !== FOUNDATION)) throw invalid('role', 'Pick a role of your plan.');
      return narrow(ctx, input);
    case 'rebuild': throw invalid('option', 'Ask the planner for a rebuild first.');
  }
}

export function previewOf(ctx: ReplanContext, proposal: Proposal, basis: string): ReplanPreview {
  return { option: proposal.option, label: REPLAN_LABELS[proposal.option], summary: proposal.summary, basis, input: proposal.input, ...diffOf(ctx, proposal) };
}

/** One line per change for What changed (D-208). */
export function detailsOf(diff: PlanDiff): string[] {
  const items = diff.changes.flatMap((c) => {
    if (c.kind === 'drop') return [`Dropped “${c.title}” (${c.reason})`];
    if (c.kind === 'move') return [`Moved “${c.title}” from week ${c.fromWeek} to week ${c.toWeek} (${c.reason})`];
    if (c.kind === 'add') return [`Added “${c.title}” to week ${c.toWeek}`];
    return [];
  });
  const weeks = diff.weeks.filter((w) => w.availableAfter !== w.availableBefore).map((w) => (w.availableBefore === 0 ? `Added week ${w.number}` : `Week ${w.number}: ${hoursText(w.availableAfter)} available (was ${hoursText(w.availableBefore)})`));
  return [...items, ...weeks].slice(0, 60);
}

function countsText(diff: PlanDiff): string {
  const count = (kind: string) => diff.changes.filter((c) => c.kind === kind).length;
  const parts = [[count('drop'), 'dropped'], [count('move'), 'moved'], [count('add'), 'added']].filter(([n]) => n !== 0).map(([n, w]) => `${n} ${w}`);
  return parts.length > 0 ? parts.join(', ') : 'time changed';
}

export function createReplan<State extends { dir: string; plan: PlanFile | null }>(core: ReplanCore<State>) {
  /** Run with the current plan in the queue; `none` answers when there is no library or no plan. */
  function withPlan<T>(run: (ctx: ReplanContext, dir: string, plan: PlanFile) => Promise<T>, options: { write?: boolean; none?: (library: boolean) => Promise<T> } = {}): Promise<T> {
    return core.queue(async () => {
      const dir = options.write ? await core.writableFolder() : core.folder();
      if (dir === undefined) {
        if (options.none) return options.none(false);
        throw new BankError('no_library', 'Choose a library folder in Settings first.', 409);
      }
      const state = await core.current(dir);
      if (!state.plan) return options.none ? options.none(true) : Promise.reject(noPlan());
      return run(await core.contextOf({ ...state, plan: state.plan }), dir, state.plan);
    });
  }

  function optionView(ctx: ReplanContext, basis: string, option: ReplanOption, week: number | null): OptionView {
    const input: ReplanInput = week === null ? { option } : { option, week };
    const proposal = proposalFor(ctx, input);
    const base = { id: option, label: REPLAN_LABELS[option], recommended: option === 'trim' || option === 'week-trim' };
    if (!proposal) return { ...base, summary: 'No role to set aside.', available: false, note: 'Your plan has no role overlay.', input, preview: null };
    return { ...base, summary: proposal.summary, available: true, note: null, input: proposal.input, preview: previewOf(ctx, proposal, basis) };
  }

  const emptyView = async (library: boolean): Promise<CatchUpView> => ({
    library, hasPlan: false, today: core.today(), schedule: null, week: null, ended: false, weeksLeft: 0, roles: [], options: [], rebuild: { planner: await core.planner(), proposal: null },
  });

  /** GET /api/plan/catch-up: the state and every option's preview for its default input. */
  function catchUp(week?: number): Promise<CatchUpView> {
    return withPlan(async (ctx, dir) => {
      const now = currentWeek(ctx.plan, ctx.today);
      const scope = week === undefined ? null : checkWeek(ctx, week);
      const basis = basisOf(ctx);
      const saved = now === null || scope !== null ? null : await core.rebuild.saved(dir);
      return {
        library: true, hasPlan: true, today: ctx.today, schedule: scheduleOf(ctx), week: scope, ended: now === null,
        weeksLeft: now === null ? 0 : ctx.plan.weeks.length - now + 1,
        roles: ctx.plan.layers.filter((l) => l.id !== FOUNDATION).map((l) => ({ id: l.id, name: ctx.names.get(l.id) ?? l.id })),
        options: now === null ? [] : (scope === null ? OPTIONS : WEEK_OPTIONS).map((o) => optionView(ctx, basis, o, scope)),
        rebuild: { planner: await core.planner(), proposal: saved?.basis === basis ? previewOf(ctx, saved.proposal, basis) : null },
      };
    }, { none: emptyView });
  }

  /** POST /api/plan/catch-up/preview: a deterministic option with other inputs, or a rebuild (one planner call). */
  function preview(input: ReplanInput): Promise<ReplanPreview> {
    if (input.option === 'rebuild') return rebuildPreview();
    return withPlan(async (ctx) => {
      const proposal = proposalFor(ctx, input);
      if (!proposal) throw invalid('role', 'Your plan has no role to set aside.');
      return previewOf(ctx, proposal, basisOf(ctx));
    });
  }

  /** The planner call runs outside the queue; its proposal is saved for Apply with the basis it was made from. */
  async function rebuildPreview(): Promise<ReplanPreview> {
    const { ctx, dir } = await withPlan(async (c, d) => {
      if (currentWeek(c.plan, c.today) === null) throw invalid('option', 'Your plan has ended. Build a new one in Getting started.');
      return { ctx: c, dir: d };
    }, { write: true });
    const basis = basisOf(ctx);
    return previewOf(ctx, await core.rebuild.make(ctx, dir, basis), basis);
  }

  async function proposalToApply(ctx: ReplanContext, dir: string, input: ReplanApply): Promise<Proposal> {
    if (input.option !== 'rebuild') {
      const proposal = proposalFor(ctx, input);
      if (!proposal) throw invalid('role', 'Your plan has no role to set aside.');
      return proposal;
    }
    const saved = await core.rebuild.saved(dir);
    if (!saved) throw new BankError('not_found', 'There is no rebuilt plan to apply. Ask the planner again.', 404);
    if (saved.basis !== input.basis) throw stale();
    return saved.proposal;
  }

  /**
   * Write a proposal as one change line holding the whole previous plan (D-218), shared by a
   * re-plan Apply and a coach Apply (015, D-228); answers the line's id.
   */
  async function writeProposal(ctx: ReplanContext, dir: string, proposal: DiffInput, line: { source: 're-plan' | 'coach'; summary: (diff: PlanDiff) => string; reason: string }): Promise<string> {
    if (JSON.stringify(proposal.plan) === JSON.stringify(ctx.plan)) throw new BankError('no_change', 'This option changes nothing in your plan.', 409);
    const checked = PlanFileSchema.safeParse(proposal.plan);
    if (!checked.success || planFileProblem(checked.data)) throw invalid('option', 'This option would make a plan that cannot be saved. Pick another option.');
    const diff = diffOf(ctx, proposal);
    const generated = core.iso();
    await core.savePlan(dir, { ...proposal.plan, generated });
    return core.append(dir, { at: generated, source: line.source, summary: line.summary(diff), reason: line.reason, before: { plan: ctx.plan }, after: { generated }, details: detailsOf(diff) });
  }

  /** POST /api/plan/catch-up/apply: the proposal, if the plan is still the one previewed, written with one re-plan line. */
  function apply(input: ReplanApply): Promise<PlanView> {
    return withPlan(async (ctx, dir) => {
      if (basisOf(ctx) !== input.basis) throw stale();
      const proposal = await proposalToApply(ctx, dir, input);
      await writeProposal(ctx, dir, proposal, { source: 're-plan', summary: (diff) => `Re-plan: ${REPLAN_LABELS[proposal.option]} (${countsText(diff)})`, reason: proposal.summary });
      if (proposal.option === 'rebuild') await rm(join(dir, PROPOSAL_FILE), { force: true });
      return core.viewOf(await core.current(dir));
    }, { write: true });
  }

  const coachPreviewOf = (ctx: ReplanContext, draft: CoachDraft): CoachPreview => ({ label: COACH_PREVIEW_LABEL, summary: draft.summary, basis: basisOf(ctx), ...diffOf(ctx, draft) });

  /** A coach proposal's preview against the current plan; nothing is written (015). */
  function proposalPreview(block: CoachProposalBlock): Promise<CoachPlanCheck> {
    return withPlan<CoachPlanCheck>(async (ctx) => {
      const check = coachProposal(ctx, block);
      if (!check.proposal) return { state: 'invalid', problem: check.problem!, warnings: check.warnings };
      return { state: 'ok', preview: coachPreviewOf(ctx, check.proposal), warnings: check.warnings };
    }, { none: async () => ({ state: 'no-plan' }) });
  }

  /** Apply a coach proposal previewed on `basis` as one `coach` line with Undo (015, D-228). */
  function applyProposal(input: CoachProposalBlock & { basis: string }): Promise<{ view: PlanView; changeId: string }> {
    return withPlan(async (ctx, dir) => {
      if (basisOf(ctx) !== input.basis) throw stale();
      const check = coachProposal(ctx, input);
      if (!check.proposal) throw new BankError('invalid_proposal', check.problem!, 409);
      const changeId = await writeProposal(ctx, dir, check.proposal, { source: 'coach', summary: (diff) => `Coach: ${input.summary} (${countsText(diff)})`, reason: input.summary });
      return { view: await core.viewOf(await core.current(dir)), changeId };
    }, { write: true });
  }

  return { catchUp, preview, apply, proposalPreview, applyProposal };
}
