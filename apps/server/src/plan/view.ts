import {
  type ChangeEntry,
  type ChangeView,
  FOUNDATION,
  type LayerView,
  type PlanBody,
  type PlanFile,
  type PlanItemFile,
  type ReadinessView,
  type RoleSummary,
  weekCapacity,
  weekOf,
  weekRange,
  type WeekView,
} from '@interview-prep/shared';
import type { ContentSnapshot } from '../content/index.ts';
import type { ReplanContext } from './context.ts';
import type { SessionFact } from '../history/index.ts';
import { foundationMinutes, totalMinutes, weekFlags } from './enforce.ts';
import type { PlanLog } from './files.ts';
import { type ItemProgress, progressOf } from './progress.ts';
import { readinessOf } from './readiness.ts';
import { scheduleOf } from './schedule.ts';

/** Everything the plan screen shows, derived on read (FR-012); nothing here is stored. */
export interface ViewInput {
  plan: PlanFile;
  today: string;
  /** Every role (archived and closed included), for names, state and next dates. */
  roles: readonly RoleSummary[];
  snapshot: ContentSnapshot;
  facts: readonly SessionFact[];
  log: PlanLog;
}

const MAX_CHANGES = 30;
const roleState = (role: RoleSummary | undefined): LayerView['roleState'] => (!role ? 'missing' : role.archived ? 'archived' : role.stage === 'closed' ? 'closed' : 'active');
const countsToward = (item: PlanItemFile, layer: string) => item.layer === layer || item.also.includes(layer);

/** Layer id → shown name: the company, with the title when two plan layers share a company. */
function layerNames(plan: PlanFile, roles: ReadonlyMap<string, RoleSummary>): Map<string, string> {
  const companies = plan.layers.map((l) => roles.get(l.id)?.company);
  return new Map(plan.layers.map((l, i) => {
    const role = roles.get(l.id);
    if (l.id === FOUNDATION) return [l.id, 'Foundation'];
    if (!role) return [l.id, l.id];
    return [l.id, companies.filter((c) => c === role.company).length > 1 ? `${role.company} · ${role.title}` : companies[i]!];
  }));
}

function layerViews(plan: PlanFile, roles: ReadonlyMap<string, RoleSummary>, names: ReadonlyMap<string, string>): LayerView[] {
  const items = plan.weeks.flatMap((w) => w.items);
  const total = totalMinutes(items);
  return plan.layers.map((l) => {
    const role = roles.get(l.id);
    const share = total === 0 ? 0 : Math.round((totalMinutes(items.filter((i) => countsToward(i, l.id))) * 20) / total) * 5;
    const base = { id: l.id, name: names.get(l.id)!, summary: l.summary, share };
    if (l.id === FOUNDATION) return { ...base, kind: 'foundation', title: null, next: null, roleState: null };
    return { ...base, kind: 'role', title: role?.title ?? null, next: role?.next ? { name: role.next.label, date: role.next.date } : null, roleState: roleState(role) };
  });
}

function itemView(item: PlanItemFile, progress: ItemProgress | undefined, snapshot: ContentSnapshot) {
  return {
    id: item.id, title: item.title, layer: item.layer, also: item.also, kind: item.kind, minutes: item.minutes, day: item.day ?? null,
    category: item.category ?? null, categoryName: snapshot.taxonomy.categories.find((c) => c.id === item.category)?.name ?? null,
    question: item.question ?? null, questionTitle: item.question ? (snapshot.questionsById.get(item.question)?.title ?? null) : null,
    ...(item.story ? { story: item.story } : {}),
    collection: item.collection ?? null, round: item.round ?? null, condition: item.condition ?? null, reason: item.reason,
    status: progress?.status ?? 'todo', doneBy: progress?.doneBy ?? null, session: progress?.session ?? null,
  };
}

function weekViews(input: ViewInput, current: number | null): WeekView[] {
  const { plan, snapshot } = input;
  const progress = progressOf(plan, input.facts);
  return plan.weeks.map((week, index) => ({
    number: index + 1,
    ...weekRange(plan.start, index + 1),
    theme: week.theme,
    plannedMinutes: totalMinutes(week.items),
    availableMinutes: weekCapacity(plan, index),
    foundationMinutes: foundationMinutes(week.items),
    current: current === index + 1,
    flags: weekFlags(week.items, plan.rules, weekCapacity(plan, index)),
    items: week.items.map((item) => itemView(item, progress.get(item.id), snapshot)),
  }));
}

function readinessViews(input: ViewInput, names: ReadonlyMap<string, string>): ReadinessView[] {
  return input.plan.readiness.map((t) => ({
    layer: t.layer, layerName: names.get(t.layer) ?? t.layer, round: t.round ?? null, category: t.category,
    categoryName: input.snapshot.taxonomy.categories.find((c) => c.id === t.category)?.name ?? t.category, target: t.target,
    ...readinessOf(t, input.facts),
  }));
}

/** The coach note: the newest change the coach made (not your own rules edits) that is not undone (D-186). */
function noteOf(plan: PlanFile, log: PlanLog): PlanBody['note'] {
  const latest = [...log.lines].reverse().find((l) => !log.undone.has(l.id) && l.source !== 'rules');
  if (latest) return { at: latest.at, text: latest.reason ?? latest.summary };
  return plan.note ? { at: plan.generated, text: plan.note } : null;
}

/** The re-plan rules' view of this plan (014): item states, readiness labels and names. */
export function contextFor(input: ViewInput): ReplanContext {
  const roles = new Map(input.roles.map((r) => [r.slug, r]));
  const names = layerNames(input.plan, roles);
  const states = new Map([...progressOf(input.plan, input.facts)].map(([id, p]) => [id, p.status]));
  const readiness = readinessViews(input, names).map((r) => ({ layer: r.layer, round: r.round, category: r.category, label: r.label }));
  return { plan: input.plan, today: input.today, states, readiness, names, categories: new Map(input.snapshot.taxonomy.categories.map((c) => [c.id, c.name])) };
}

/** The plan screen's body (contracts/ui.md, data-model.md PlanBody). */
export function buildPlanBody(input: ViewInput): PlanBody {
  const { plan, today } = input;
  const roles = new Map(input.roles.map((r) => [r.slug, r]));
  const names = layerNames(plan, roles);
  const week = weekOf(plan.start, today);
  const current = week >= 1 && week <= plan.weeks.length ? week : null;
  const end = weekRange(plan.start, plan.weeks.length).end;
  const inPlan = new Set(plan.layers.map((l) => l.id));
  return {
    start: plan.start, end, weeklyMinutes: plan.weekly_minutes, currentWeek: current, ended: today > end,
    generatedAt: plan.generated, generatedWith: plan.generated_with, note: noteOf(plan, input.log),
    rules: { practiceDays: plan.rules.practice_days, maxMocksPerWeek: plan.rules.max_mocks_per_week, foundationFloor: plan.rules.foundation_floor },
    layers: layerViews(plan, roles, names), weeks: weekViews(input, current), readiness: readinessViews(input, names),
    notInPlan: input.roles.filter((r) => !inPlan.has(r.slug) && roleState(r) === 'active').map((r) => ({ slug: r.slug, name: r.company })),
    schedule: scheduleOf(contextFor(input)),
  };
}

function checkDetails(checks: { dropped: number; cleared: number } | undefined): string[] {
  const lines: string[] = [];
  if (checks?.dropped) lines.push(`${checks.dropped} planner item${checks.dropped === 1 ? ' was' : 's were'} left out: not for a layer or week of this plan.`);
  if (checks?.cleared) lines.push(`${checks.cleared} unknown reference${checks.cleared === 1 ? ' was' : 's were'} removed (a question, category, collection or round not in your library).`);
  return lines;
}

/** What changed: the plan's log and the inbox's, newest first, without moving either file (D-172). */
export function mergeChanges(log: PlanLog, inbox: readonly ChangeView[]): ChangeEntry[] {
  const plan: ChangeEntry[] = log.lines.map((l) => ({
    key: `plan:${l.id}`, id: l.id, at: l.at, source: l.source, summary: l.summary, reason: l.reason ?? null,
    details: [...(l.trimmed ?? []).map((t) => `Week ${t.week}: left out “${t.title}” (${t.why})`), ...checkDetails(l.checks), ...(l.details ?? [])], undoneAt: log.undone.get(l.id) ?? null,
  }));
  const fromInbox: ChangeEntry[] = inbox.map((c) => ({
    key: `inbox:${c.id}`, id: c.id, at: c.at, source: 'inbox', summary: c.summary, reason: c.itemTitle ? `From the inbox: ${c.itemTitle}` : 'From the inbox', details: [], undoneAt: c.undoneAt,
  }));
  return [...plan, ...fromInbox].sort((a, b) => b.at.localeCompare(a.at) || b.key.localeCompare(a.key)).slice(0, MAX_CHANGES);
}
