import { addDays, type IntakeFile, type RoleDetail, type RulesFile, STAGE_LABELS, WEEKDAY_LABELS, weekOf } from '@interview-prep/shared';
import type { PromptLoader } from '../ai/index.ts';
import type { ContentSnapshot } from '../content/index.ts';
import type { SessionFact } from '../history/index.ts';

/** The planner request (research R2): the intake, the included roles, scores and the bank. */

export const PLANNER_PROMPT_ID = 'planner/system';
const REQUEST_PROMPT_ID = 'planner/plan';
export const MAX_PROMPT_QUESTIONS = 150;

/** What the planner is told about one included role. */
export interface PlanRole {
  slug: string;
  company: string;
  title: string;
  level: string | null;
  stage: string;
  rounds: { name: string; date: string | null; done: boolean }[];
  /** Confirmed themes as "name (keywords)". */
  themes: string[];
}

export function toPlanRole(detail: RoleDetail): PlanRole {
  const { role, track, themes } = detail;
  const levelName = role.level ? track.levels.find((l) => l.id === role.level!.id)?.name : undefined;
  const confirmed = themes?.status === 'confirmed' ? themes.themes : [];
  return {
    slug: role.slug, company: role.company, title: role.title, stage: STAGE_LABELS[role.stage],
    level: levelName ? `${levelName} (${role.level!.status})` : null,
    rounds: role.rounds.map((r) => ({ name: r.name, date: r.date, done: r.done })),
    themes: confirmed.map((t) => `${t.name} (${t.keywords.join(', ')})`),
  };
}

export interface PlanRequestInput {
  today: string;
  start: string;
  weeks: number;
  weeklyMinutes: number;
  rules: RulesFile;
  intake: IntakeFile;
  roles: readonly PlanRole[];
  snapshot: ContentSnapshot;
  facts: readonly SessionFact[];
}

const dayText = (day: string) => new Date(`${day}T00:00:00.000Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const lines = (list: readonly string[], none: string) => (list.length > 0 ? list.join('\n') : none);

export function weeksText(start: string, weeks: number): string {
  return Array.from({ length: weeks }, (_, i) => `Week ${i + 1}: ${dayText(addDays(start, i * 7))} – ${dayText(addDays(start, i * 7 + 6))}`).join('\n');
}

function levelName(snapshot: ContentSnapshot, id: string | undefined): string {
  const levels = [...snapshot.scale.tracks.em.levels, ...snapshot.scale.tracks.ic.levels];
  return id === undefined ? 'Not given' : (levels.find((l) => l.id === id)?.name ?? id);
}

function directionText(intake: IntakeFile, snapshot: ContentSnapshot): string {
  return intake.tracks.map((t) => `${snapshot.scale.tracks[t].name}, target ${levelName(snapshot, intake.target_levels[t])}`).join('; ');
}

export function scoresText(facts: readonly SessionFact[], snapshot: ContentSnapshot): string {
  const rows = snapshot.taxonomy.categories.flatMap((c) => {
    const graded = facts.filter((f) => f.type === c.id && f.score !== null).sort((a, b) => b.started.localeCompare(a.started)).slice(0, 3);
    if (graded.length === 0) return [];
    const mean = graded.reduce((sum, f) => sum + f.score!, 0) / graded.length;
    return [`${c.name}: ${mean.toFixed(1)} (latest ${graded.length} graded)`];
  });
  return lines(rows, 'No graded sessions yet.');
}

export function roleText(role: PlanRole, start: string): string {
  const rounds = role.rounds.map((r) => `- ${r.name}${r.done ? ' · done' : ''}${r.date ? ` · ${r.date} (plan week ${weekOf(start, r.date)})` : ' · no date'}`);
  return [`## ${role.slug}`, `Company: ${role.company}`, `Title: ${role.title}`, `Level: ${role.level ?? 'Not mapped'}`, `Stage: ${role.stage}`, 'Rounds:', lines(rounds, '- None listed'), `Confirmed themes: ${role.themes.join('; ') || 'None'}`].join('\n');
}

/**
 * Up to `cap` questions, taken round-robin by category in taxonomy order (each keeping its bank
 * order; categories not in the taxonomy come last), so a large bank still shows every category (D-510).
 */
export function balancedQuestions<Q extends { category: string }>(questions: readonly Q[], categoryOrder: readonly string[], cap: number): Q[] {
  const groups = new Map<string, Q[]>(categoryOrder.map((id) => [id, []]));
  for (const q of questions) {
    const group = groups.get(q.category);
    if (group) group.push(q);
    else groups.set(q.category, [q]);
  }
  const queues = [...groups.values()].filter((g) => g.length > 0);
  const picked: Q[] = [];
  for (let round = 0; picked.length < cap && queues.some((g) => g.length > round); round += 1) {
    for (const group of queues) if (group[round] && picked.length < cap) picked.push(group[round]!);
  }
  return picked;
}

export function catalog(snapshot: ContentSnapshot) {
  const categories = snapshot.taxonomy.categories.map((c) => `- ${c.id}: ${c.name} (${c.subcategories.map((s) => s.name).join(', ')})`);
  const collections = snapshot.collections.map((c) => `- ${c.id}: ${c.name}`);
  const questions = balancedQuestions(snapshot.questions, snapshot.taxonomy.categories.map((c) => c.id), MAX_PROMPT_QUESTIONS).map((q) => `- ${q.id} · ${q.category} · ${q.title}`);
  return { categories: lines(categories, 'None.'), collections: lines(collections, 'None.'), questions: lines(questions, 'None.') };
}

/** The rendered `planner/plan` prompt. */
export function planRequest(prompts: PromptLoader, input: PlanRequestInput): Promise<string> {
  const { intake, snapshot, rules } = input;
  const ratings = snapshot.taxonomy.categories.flatMap((c) => (intake.self_ratings[c.id] ? [`${c.name}: ${intake.self_ratings[c.id]}/5`] : []));
  return prompts.render(REQUEST_PROMPT_ID, {
    today: input.today,
    weeks: weeksText(input.start, input.weeks),
    weekly_minutes: String(input.weeklyMinutes),
    practice_days: rules.practice_days.map((d) => WEEKDAY_LABELS[d]).join(', '),
    rules: `Foundation floor: ${rules.foundation_floor}% of each week's minutes\nMocks per week: at most ${rules.max_mocks_per_week}`,
    direction: directionText(intake, snapshot),
    level_today: levelName(snapshot, intake.level_today),
    current_role: intake.current_role ?? 'Not given',
    self_ratings: lines(ratings, 'None given.'),
    scores: scoresText(input.facts, snapshot),
    notes: intake.notes ?? 'None.',
    roles: input.roles.length > 0 ? input.roles.map((r) => roleText(r, input.start)).join('\n\n') : 'No roles included: build the foundation plan only (no overlays).',
    ...catalog(snapshot),
  });
}

