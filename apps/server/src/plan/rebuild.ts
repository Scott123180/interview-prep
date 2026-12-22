import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  type AiUsedInfo,
  FOUNDATION,
  PLAN_KIND_LABELS,
  PLAN_LIMITS,
  type PlanFile,
  type PlanItemFile,
  type RoleDetail,
  type Trimmed,
  WEEKDAY_LABELS,
  weekCapacity,
  type WeekFile,
  weekRange,
} from '@interview-prep/shared';
import type { AiRuntime } from '../ai/index.ts';
import type { ContentSnapshot } from '../content/index.ts';
import type { SessionFact } from '../history/index.ts';
import { BankError, writeFileAtomic } from '../questionBank/index.ts';
import { checkAnswer, PlannerAnswerSchema } from './answer.ts';
import { PLAN_TIMEOUT_MS } from './build.ts';
import { currentWeek, dueDay, entriesOf, isMissed, plural, type ReplanContext, stateOf } from './context.ts';
import { enforcePlan } from './enforce.ts';
import { PROPOSAL_FILE, readProposalText, renderProposalFile } from './files.ts';
import type { Proposal } from './options.ts';
import { roomOf, slotOf } from './place.ts';
import { catalog, PLANNER_PROMPT_ID, roleText, scoresText, toPlanRole, weeksText } from './request.ts';

/** Rebuild the remaining weeks through the planner (research R7, D-217): one call, 012's checks and enforcement. */

const REQUEST_PROMPT_ID = 'planner/replan';

export interface RebuildDeps {
  ai: AiRuntime;
  snapshot: () => ContentSnapshot;
  /** Role details of the plan's overlays; unreadable roles are left out. */
  roles: (slugs: readonly string[]) => Promise<RoleDetail[]>;
  facts: () => Promise<SessionFact[]>;
  iso: () => string;
}

/** The remaining weeks: the current one (numbered 1 for the planner) to the last, and their capacities. */
export function remainingOf(ctx: ReplanContext) {
  const now = currentWeek(ctx.plan, ctx.today)!;
  const count = ctx.plan.weeks.length - now + 1;
  const capacities = Array.from({ length: count }, (_, i) => (i === 0 ? Math.max(roomOf(ctx, ctx.plan, now, []), 0) : weekCapacity(ctx.plan, now - 1 + i)));
  return { now, count, start: weekRange(ctx.plan.start, now).start, capacities };
}

const itemLine = (item: PlanItemFile, week: number) => `- ${item.title} · ${item.layer} · ${PLAN_KIND_LABELS[item.kind]}${item.category ? ` · ${item.category}` : ''} · week ${week}`;
const lines = (list: readonly string[], none: string) => (list.length > 0 ? list.join('\n') : none);

/** The rendered `planner/replan` request: no transcripts, only titles, states and scores. */
export function replanRequest(ai: AiRuntime, ctx: ReplanContext, input: { roles: readonly RoleDetail[]; snapshot: ContentSnapshot; facts: readonly SessionFact[] }): Promise<string> {
  const { count, start, capacities } = remainingOf(ctx);
  const entries = entriesOf(ctx.plan);
  const { rules } = ctx.plan;
  return ai.prompts.render(REQUEST_PROMPT_ID, {
    today: ctx.today, weeks: weeksText(start, count), this_week: String(capacities[0]), weekly_minutes: String(ctx.plan.weekly_minutes),
    practice_days: rules.practice_days.map((d) => WEEKDAY_LABELS[d]).join(', '),
    rules: `Foundation floor: ${rules.foundation_floor}% of each week's minutes\nMocks per week: at most ${rules.max_mocks_per_week}`,
    layers: ctx.plan.layers.map((l) => `- ${l.id}: ${l.summary}${l.rounds.map((r) => ` · ${r.name} ${r.date}`).join('')}`).join('\n'),
    done: lines(entries.filter((e) => stateOf(ctx, e.item) === 'done').map((e) => itemLine(e.item, e.week)), 'Nothing yet.'),
    missed: lines(entries.filter((e) => isMissed(ctx, e)).map((e) => itemLine(e.item, e.week)), 'Nothing.'),
    scores: scoresText(input.facts, input.snapshot),
    roles: input.roles.length > 0 ? input.roles.map((d) => roleText(toPlanRole(d), start)).join('\n\n') : 'No roles: plan the foundation only.',
    ...catalog(input.snapshot),
  });
}

const highestId = (plan: PlanFile) => Math.max(0, ...plan.weeks.flatMap((w) => w.items).map((i) => Number(i.id.slice(1)) || 0));

/** New items of this week on a day already gone get the first practice day left (or no day). */
function dayFixed(ctx: ReplanContext, item: PlanItemFile, week: number): PlanItemFile {
  if (!item.day || dueDay(ctx.plan, week, item.day) >= ctx.today) return item;
  const { day: _gone, ...rest } = item;
  const day = slotOf(ctx, ctx.plan, item, week)?.day;
  return day === undefined ? rest : { ...rest, day };
}

/** Past weeks keep their items (missed → skipped); later weeks keep done and skipped items and take the new ones. */
export function mergeRebuild(ctx: ReplanContext, weeks: readonly WeekFile[], extra: { note: string; setting: AiUsedInfo }): PlanFile {
  const now = currentWeek(ctx.plan, ctx.today)!;
  let next = highestId(ctx.plan);
  const merged = ctx.plan.weeks.map((w, i): WeekFile => {
    const number = i + 1;
    if (number < now) return { ...w, items: w.items.map((item) => (isMissed(ctx, { item, week: number, order: 0 }) ? { ...item, status: 'skipped' as const } : item)) };
    const fresh = weeks[number - now]!;
    const kept = w.items.filter((item) => stateOf(ctx, item) !== 'todo');
    const items = fresh.items.slice(0, Math.max(PLAN_LIMITS.itemsPerWeek - kept.length, 0)).map((item) => dayFixed(ctx, { ...item, id: `i${(next += 1)}` }, number));
    return { ...w, theme: fresh.theme, items: [...kept, ...items] };
  });
  return { ...ctx.plan, note: extra.note, generated_with: extra.setting, weeks: merged };
}

const trimmedText = (t: Trimmed, now: number) => `Week ${t.week + now - 1}: left out “${t.title}” (${t.why})`;

/** The rebuild: one planner call, its answer checked, enforced and merged; the proposal saved for Apply. */
export function createRebuild(deps: RebuildDeps) {
  const job = deps.ai.forJob('planner');

  async function ask(ctx: ReplanContext) {
    const snapshot = deps.snapshot();
    const overlays = ctx.plan.layers.filter((l) => l.id !== FOUNDATION);
    const [roles, facts] = await Promise.all([deps.roles(overlays.map((l) => l.id)), deps.facts()]);
    const [system, prompt, setting] = await Promise.all([deps.ai.prompts.render(PLANNER_PROMPT_ID), replanRequest(deps.ai, ctx, { roles, snapshot, facts }), job.setting()]);
    const answer = await job.complete({ promptId: PLANNER_PROMPT_ID, system, prompt, schema: PlannerAnswerSchema, timeoutMs: PLAN_TIMEOUT_MS });
    const detail = new Map(roles.map((d) => [d.role.slug, d]));
    const roleMap = new Map(overlays.map((l) => [l.id, { company: detail.get(l.id)?.role.company ?? l.id, rounds: detail.get(l.id)?.role.rounds.map((r) => r.name) ?? l.rounds.map((r) => r.name) }]));
    const questions = new Map(snapshot.questions.map((q) => [q.id, q.category]));
    const checked = checkAnswer(answer, { weeks: remainingOf(ctx).count, roles: roleMap, categories: new Set(snapshot.taxonomy.categories.map((c) => c.id)), questions, collections: new Set(snapshot.collections.map((c) => c.id)) });
    return { checked, setting };
  }

  /** Ask the planner, then save the proposal with the plan's basis. Refused drafts answer 502 `plan_rejected`. */
  async function make(ctx: ReplanContext, dir: string, basis: string): Promise<Proposal> {
    const { now, count, capacities } = remainingOf(ctx);
    const { checked, setting } = await ask(ctx);
    const enforced = enforcePlan(checked.weeks, ctx.plan.rules, ctx.plan.weekly_minutes, capacities);
    if (!enforced.ok) throw new BankError('plan_rejected', enforced.reason.replace(/week (\d+)/, (_, n: string) => `week ${Number(n) + now - 1}`), 502);
    const plan = mergeRebuild(ctx, enforced.weeks, { note: checked.note, setting });
    const left = new Set(entriesOf(plan).map((e) => e.item.id));
    const notes = new Map(entriesOf(ctx.plan).filter((e) => !left.has(e.item.id) || (isMissed(ctx, e) && e.week < now)).map((e) => [e.item.id, 'left out of the rebuilt plan']));
    const added = enforced.weeks.reduce((sum, w) => sum + w.items.length, 0);
    const weeks = count === 1 ? `week ${now}` : `weeks ${now}–${now + count - 1}`;
    const proposal: Proposal = {
      option: 'rebuild', input: { option: 'rebuild' }, plan, notes, kept: [], warnings: enforced.trimmed.map((t) => trimmedText(t, now)),
      summary: `Rebuild ${weeks} around your progress: ${plural(added, 'new item')}.`,
    };
    await writeFileAtomic(join(dir, PROPOSAL_FILE), renderProposalFile({ option: 'rebuild', basis, made: deps.iso(), ai: setting, summary: proposal.summary, plan, notes: Object.fromEntries(notes), warnings: proposal.warnings }));
    return proposal;
  }

  /** The saved proposal and the basis it was made from, or null when there is none (or it cannot be read). */
  async function saved(dir: string): Promise<{ basis: string; proposal: Proposal } | null> {
    const file = join(dir, PROPOSAL_FILE);
    const text = await readFile(file, 'utf8').catch(() => undefined);
    const read = text === undefined ? undefined : readProposalText(text, file);
    if (!read?.ok) return null;
    const { basis, summary, plan, notes, warnings } = read.proposal;
    return { basis, proposal: { option: 'rebuild', input: { option: 'rebuild' }, summary, plan, notes: new Map(Object.entries(notes)), kept: [], warnings } };
  }

  return { make, saved };
}
