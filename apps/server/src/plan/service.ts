import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import {
  type ChangeLine,
  DEFAULT_RULES,
  type FileIssue,
  type IntakeInput,
  type IntakeView,
  type ItemState,
  localDay,
  mondayOf,
  type PlanFile,
  type PlanView,
  type Rules,
  type RulesFile,
  weekOf,
  weeksForHorizon,
} from '@interview-prep/shared';
import { type AiRuntime, isAiFailure } from '../ai/index.ts';
import type { ContentLibrary } from '../content/index.ts';
import type { HistoryService } from '../history/index.ts';
import type { Inbox } from '../inbox/index.ts';
import { BankError, serialized, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';
import type { RoleService } from '../roles/index.ts';
import { reconcileRounds } from './adjust.ts';
import { createPlanner } from './build.ts';
import { moveOffDays } from './enforce.ts';
import { appendPlanLine, INTAKE_FILE, PLAN_CHANGES_FILE, PLAN_FILE, type PlanLog, readIntakeText, readPlanLog, readPlanText, renderIntakeFile, renderPlanFile } from './files.ts';
import { intakeFile, intakeProblems, intakeView } from './intake.ts';
import { applyPatch, matchesPatch, positionsOf } from './patches.ts';
import { progressOf } from './progress.ts';
import { createRebuild } from './rebuild.ts';
import { createReplan } from './replan.ts';
import { rollForward } from './roll.ts';
import { buildSummary, rollSummary, rulesSummary, shiftSummary } from './summaries.ts';
import { buildPlanBody, contextFor, mergeChanges } from './view.ts';

export interface PlanServiceOptions {
  content: ContentLibrary;
  ai: AiRuntime;
  roles: Pick<RoleService, 'list' | 'get'>;
  history: Pick<HistoryService, 'facts'>;
  inbox: Pick<Inbox, 'changes'>;
  /** Clock for "today" and change times; tests inject a fixed one. */
  now?: () => number;
}

interface Current {
  dir: string;
  plan: PlanFile | null;
  issue: FileIssue | null;
  log: PlanLog;
}

const PLAN_DIR = ['plans', 'main'] as const;
const readOrNone = (file: string) => readFile(file, 'utf8').catch(() => undefined);
const noPlan = () => new BankError('not_found', 'There is no plan yet. Build one in Getting started.', 404);
const conflict = (code: 'already_undone' | 'overtaken' | 'done_by_session', message: string) => new BankError(code, message, 409);
const toRulesFile = (r: Rules): RulesFile => ({ practice_days: r.practiceDays, max_mocks_per_week: r.maxMocksPerWeek, foundation_floor: r.foundationFloor });

function aiFailed(error: unknown): unknown {
  if (!isAiFailure(error)) return error;
  console.warn(`Plan generation failed (${error.source}, ${error.kind}): ${error.detail}`);
  return new BankError('ai_failed', error.userMessage, 502);
}

/** The prep plan (specs/012-prep-plan): intake, build, view, hand marks, rules, undo and auto-adjust. */
export function createPlanService(options: PlanServiceOptions) {
  const { content, roles, history, inbox } = options;
  const now = options.now ?? Date.now;
  const iso = () => new Date(now()).toISOString();
  const today = () => localDay(new Date(now()));
  const planner = createPlanner(options.ai);
  const queue = serialized();
  const folder = () => {
    const libraryDir = content.roots().libraryDir;
    return libraryDir === undefined ? undefined : join(libraryDir, ...PLAN_DIR);
  };
  const writableFolder = async () => join(await writableLibrary(content.roots()), ...PLAN_DIR);

  async function readLog(dir: string): Promise<PlanLog> {
    const file = join(dir, PLAN_CHANGES_FILE);
    return readPlanLog((await readOrNone(file)) ?? '', file);
  }

  async function append(dir: string, line: Omit<ChangeLine, 'id'>): Promise<string> {
    const id = (await readLog(dir)).nextId;
    await appendPlanLine(join(dir, PLAN_CHANGES_FILE), { id, ...line });
    return id;
  }

  const savePlan = (dir: string, plan: PlanFile) => writeFileAtomic(join(dir, PLAN_FILE), renderPlanFile(plan));

  /** Moved round dates shift their items and are logged (D-179); the reconciled plan is written. */
  async function reconcile(dir: string, plan: PlanFile): Promise<PlanFile> {
    const details = await Promise.all(plan.layers.slice(1).map((l) => roles.get(l.id).catch(() => undefined)));
    const rounds = new Map(details.flatMap((d) => (d ? [[d.role.slug, d.role.rounds.map((r) => ({ name: r.name, date: r.date }))] as const] : [])));
    const result = reconcileRounds(plan, rounds);
    if (!result.changed) return plan;
    await savePlan(dir, result.plan);
    for (const shift of result.shifts) {
      const company = details.find((d) => d?.role.slug === shift.layer)?.role.company ?? shift.layer;
      await append(dir, {
        at: iso(), source: 'auto-adjust', summary: shiftSummary(shift, company, plan.start), reason: "Items follow their round's date.",
        before: { items: shift.before }, after: { generated: plan.generated, items: shift.after }, round: { layer: shift.layer, name: shift.name, from: shift.from, to: shift.to },
      });
    }
    return result.plan;
  }

  /** Small slips roll forward, logged with Undo (014, D-006, D-213). */
  async function roll(dir: string, plan: PlanFile): Promise<PlanFile> {
    const states = new Map([...progressOf(plan, await history.facts())].map(([id, p]) => [id, p.status]));
    const result = rollForward({ plan, today: today(), states, readiness: [], names: new Map(), categories: new Map() });
    if (!result) return plan;
    await savePlan(dir, result.plan);
    await append(dir, {
      at: iso(), source: 'auto-adjust', summary: rollSummary(result.moves, weekOf(plan.start, today())), reason: 'You were slightly behind, so missed items moved to days with room.',
      before: { items: result.moves.map((m) => m.before) }, after: { generated: plan.generated, items: result.moves.map((m) => m.after) },
    });
    return result.plan;
  }

  /** The plan on disk now, reconciled with the roles and rolled forward, and its log. Run inside the queue. */
  async function current(dir: string): Promise<Current> {
    const file = join(dir, PLAN_FILE);
    const text = await readOrNone(file);
    const read = text === undefined ? undefined : readPlanText(text, file);
    const plan = read?.ok ? await roll(dir, await reconcile(dir, read.plan)) : null;
    return { dir, plan, issue: read && !read.ok ? read.issue : null, log: await readLog(dir) };
  }

  async function viewOf(state: Current | undefined): Promise<PlanView> {
    const planner_ = await planner.setting();
    const base = { library: state !== undefined, file: state ? join(state.dir, PLAN_FILE) : null, issue: state?.issue ?? null, today: today(), planner: planner_ };
    if (!state) return { ...base, plan: null, changes: [], changeIssues: [] };
    const [list, facts, inboxChanges] = await Promise.all([roles.list(), history.facts(), inbox.changes()]);
    const plan = state.plan ? buildPlanBody({ plan: state.plan, today: today(), roles: list.roles, snapshot: content.snapshot(), facts, log: state.log }) : null;
    return { ...base, plan, changes: mergeChanges(state.log, inboxChanges), changeIssues: state.log.issues };
  }

  const view = () => queue(async () => {
    const dir = folder();
    return viewOf(dir === undefined ? undefined : await current(dir));
  });

  /** Read, check, change and write the plan in the queue; answer the view. */
  function changePlan(apply: (state: Current & { plan: PlanFile }) => Promise<void>): Promise<PlanView> {
    return queue(async () => {
      const state = await current(await writableFolder());
      if (!state.plan) throw noPlan();
      await apply({ ...state, plan: state.plan });
      return viewOf(await current(state.dir));
    });
  }

  async function intake(): Promise<IntakeView> {
    const dir = folder();
    const base = { planner: await planner.setting() };
    if (dir === undefined) return { ...base, library: false, file: null, intake: null, issue: null, hasPlan: false };
    const file = join(dir, INTAKE_FILE);
    const [text, planText] = await Promise.all([readOrNone(file), readOrNone(join(dir, PLAN_FILE))]);
    const read = text === undefined ? undefined : readIntakeText(text, file);
    return { ...base, library: true, file, intake: read?.ok ? intakeView(read.intake) : null, issue: read && !read.ok ? read.issue : null, hasPlan: planText !== undefined };
  }

  /** Check and save the intake; the plan's start, weeks and rules for it. */
  async function saveIntake(input: IntakeInput) {
    const list = await roles.list();
    const problems = intakeProblems(input, content.snapshot(), list.roles);
    const start = mondayOf(today());
    const weeks = weeksForHorizon(input.weeks !== undefined ? { weeks: input.weeks } : { until: input.until! }, start);
    if (weeks === null) problems.push({ field: input.weeks !== undefined ? 'weeks' : 'until', message: 'Pick an end date within the next 12 weeks.' });
    if (problems.length > 0) throw new BankError('validation_failed', problems[0]!.message, 422, problems);
    const file = intakeFile(input, iso());
    const dir = await writableFolder();
    await queue(() => writeFileAtomic(join(dir, INTAKE_FILE), renderIntakeFile(file)));
    return { dir, file, start, weeks: weeks! };
  }

  async function rulesFor(dir: string, days: RulesFile['practice_days']): Promise<RulesFile> {
    const text = await readOrNone(join(dir, PLAN_FILE));
    const read = text === undefined ? undefined : readPlanText(text, '');
    const kept = read?.ok ? read.plan.rules : { max_mocks_per_week: DEFAULT_RULES.maxMocksPerWeek, foundation_floor: DEFAULT_RULES.foundationFloor };
    return { practice_days: days, max_mocks_per_week: kept.max_mocks_per_week, foundation_floor: kept.foundation_floor };
  }

  /** Save the intake, make one planner call outside the queue, then write and log the plan (FR-005–FR-014). */
  async function build(input: IntakeInput): Promise<PlanView> {
    const saved = await saveIntake(input);
    const [details, facts, rules] = await Promise.all([Promise.all(saved.file.roles.map((slug) => roles.get(slug))), history.facts(), rulesFor(saved.dir, saved.file.days)]);
    const generated = iso();
    const draft = await planner
      .draft({ today: today(), start: saved.start, weeks: saved.weeks, rules, intake: saved.file, roles: details, snapshot: content.snapshot(), facts, generated })
      .catch((error: unknown) => { throw aiFailed(error); });
    if (!draft.ok) throw new BankError('plan_rejected', draft.reason, 502);
    return queue(async () => {
      const before = await current(saved.dir);
      await savePlan(saved.dir, draft.plan);
      await append(saved.dir, {
        at: iso(), source: before.plan ? 'revision' : 'generation', summary: buildSummary(draft.plan, before.plan !== null), reason: draft.plan.note,
        before: { plan: before.plan }, after: { generated }, trimmed: draft.trimmed, checks: draft.checks,
      });
      return viewOf(await current(saved.dir));
    });
  }

  /** A hand mark (FR-020); refused while a session marks the item done. Not logged (D-174). */
  function setStatus(id: string, status: ItemState): Promise<PlanView> {
    return changePlan(async ({ dir, plan }) => {
      const item = plan.weeks.flatMap((w) => w.items).find((i) => i.id === id);
      if (!item) throw new BankError('not_found', `There is no item "${id}" in your plan.`, 404);
      const progress = progressOf(plan, await history.facts()).get(id);
      if (progress?.doneBy === 'session' && status !== 'done') throw conflict('done_by_session', 'A finished session marks this item done.');
      if (progress?.doneBy === 'session') return;
      const set = ({ status: _s, ...rest }: typeof item) => (status === 'todo' ? rest : { ...rest, status });
      await savePlan(dir, { ...plan, weeks: plan.weeks.map((w) => ({ ...w, items: w.items.map((i) => (i.id === id ? set(i) : i)) })) });
    });
  }

  /** New rules: day moves applied, other conflicts flagged, one `rules` line (FR-029). */
  function saveRules(input: Rules): Promise<PlanView> {
    return changePlan(async ({ dir, plan }) => {
      const rules = toRulesFile(input);
      if (JSON.stringify(rules) === JSON.stringify(plan.rules)) return;
      const moves = plan.weeks.map((w) => moveOffDays(w.items, rules.practice_days));
      const ids = moves.flatMap((m) => m.moved.map((x) => x.id));
      const next = { ...plan, rules, weeks: plan.weeks.map((w, i) => ({ ...w, items: moves[i]!.items })) };
      await savePlan(dir, next);
      await append(dir, {
        at: iso(), source: 'rules', summary: rulesSummary(plan.rules, rules, ids.length), reason: 'You changed the plan rules.',
        before: { rules: plan.rules, items: positionsOf(plan, ids) }, after: { generated: plan.generated, rules, items: positionsOf(next, ids) },
      });
    });
  }

  /** Undo one plan change while the plan still holds what it set (FR-026, FR-027, D-178). */
  function undo(changeId: string): Promise<PlanView> {
    return queue(async () => {
      const state = await current(await writableFolder());
      const line = state.log.lines.find((l) => l.id === changeId);
      if (!line) throw new BankError('not_found', `There is no change "${changeId}" in the plan's change log.`, 404);
      if (state.log.undone.has(changeId)) throw conflict('already_undone', 'This change was already undone.');
      if (!matchesPatch(state.plan, line.after)) throw conflict('overtaken', 'A later change moved these items. Undo it first.');
      const restored = applyPatch(state.plan, line.before);
      const next = (line.source === 're-plan' || line.source === 'coach') && restored && state.plan ? keepDoneMarks(restored, state.plan) : restored;
      if (next === null) await rm(join(state.dir, PLAN_FILE), { force: true });
      else await savePlan(state.dir, next);
      await appendPlanLine(join(state.dir, PLAN_CHANGES_FILE), { id: state.log.nextId, at: iso(), undo: changeId });
      return viewOf(await current(state.dir));
    });
  }

  /** The ids of every undone change in the whole log (the view lists only the newest changes). */
  async function undoneChanges(): Promise<ReadonlySet<string>> {
    const dir = folder();
    return dir === undefined ? new Set() : new Set((await readLog(dir)).undone.keys());
  }

  /** The re-plan (014): catch-up, previews and Apply share the queue, the reconcile and the log. */
  const rebuild = createRebuild({
    ai: options.ai, snapshot: () => content.snapshot(), facts: () => history.facts(), iso,
    roles: async (slugs) => (await Promise.all(slugs.map((s) => roles.get(s).catch(() => undefined)))).filter((d) => d !== undefined),
  });
  const replan = createReplan<Current>({
    queue, folder, writableFolder, current, viewOf, savePlan, append, iso, today, planner: () => planner.setting(),
    contextOf: async (state) => {
      const [list, facts] = await Promise.all([roles.list(), history.facts()]);
      return contextFor({ plan: state.plan, today: today(), roles: list.roles, snapshot: content.snapshot(), facts, log: state.log });
    },
    rebuild: { make: (ctx, dir, basis) => rebuild.make(ctx, dir, basis).catch((error: unknown) => { throw aiFailed(error); }), saved: rebuild.saved },
  });

  return {
    view, intake, build, setStatus, saveRules, undo, catchUp: replan.catchUp, preview: replan.preview, apply: replan.apply,
    proposalPreview: replan.proposalPreview, applyProposal: replan.applyProposal, undoneChanges,
  };
}

/** Undoing a re-plan or a coach change keeps the items marked done by hand since (research R8, 015). */
function keepDoneMarks(restored: PlanFile, now: PlanFile): PlanFile {
  const done = new Set(now.weeks.flatMap((w) => w.items).filter((i) => i.status === 'done').map((i) => i.id));
  return { ...restored, weeks: restored.weeks.map((w) => ({ ...w, items: w.items.map((i) => (done.has(i.id) ? { ...i, status: 'done' as const } : i)) })) };
}

export type PlanService = ReturnType<typeof createPlanService>;
