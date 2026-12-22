import { type IntakeFile, type PlanFile, type RoleDetail, type RulesFile, type Trimmed } from '@interview-prep/shared';
import type { AiRuntime } from '../ai/index.ts';
import type { ContentSnapshot } from '../content/index.ts';
import type { SessionFact } from '../history/index.ts';
import { checkAnswer, PlannerAnswerSchema } from './answer.ts';
import { enforcePlan } from './enforce.ts';
import { PLANNER_PROMPT_ID, planRequest, toPlanRole } from './request.ts';

/** The planner is slow and thorough (effort high); the same limit as grading (D-094). */
export const PLAN_TIMEOUT_MS = 300_000;

export interface DraftInput {
  today: string;
  start: string;
  weeks: number;
  rules: RulesFile;
  intake: IntakeFile;
  roles: readonly RoleDetail[];
  snapshot: ContentSnapshot;
  facts: readonly SessionFact[];
  generated: string;
}

export type Draft = { ok: true; plan: PlanFile; trimmed: Trimmed[]; checks: { dropped: number; cleared: number } } | { ok: false; reason: string };

/** The dated rounds each overlay is keyed to (research R6). */
const anchorsOf = (detail: RoleDetail) => detail.role.rounds.flatMap((r) => (r.date ? [{ name: r.name, date: r.date }] : []));

function contextOf(input: DraftInput) {
  return {
    weeks: input.weeks,
    roles: new Map(input.roles.map((d) => [d.role.slug, { company: d.role.company, rounds: d.role.rounds.map((r) => r.name) }])),
    categories: new Set(input.snapshot.taxonomy.categories.map((c) => c.id)),
    questions: new Map(input.snapshot.questions.map((q) => [q.id, q.category])),
    collections: new Set(input.snapshot.collections.map((c) => c.id)),
  };
}

/** One `planner` call, the answer checked and the rules enforced (FR-007–FR-011). AI failures are thrown. */
export function createPlanner(ai: AiRuntime) {
  const job = ai.forJob('planner');
  async function draft(input: DraftInput): Promise<Draft> {
    const weeklyMinutes = Math.round(input.intake.weekly_hours * 60);
    const [system, prompt, setting] = await Promise.all([
      ai.prompts.render(PLANNER_PROMPT_ID),
      planRequest(ai.prompts, { ...input, weeklyMinutes, roles: input.roles.map(toPlanRole) }),
      job.setting(),
    ]);
    const answer = await job.complete({ promptId: PLANNER_PROMPT_ID, system, prompt, schema: PlannerAnswerSchema, timeoutMs: PLAN_TIMEOUT_MS });
    const checked = checkAnswer(answer, contextOf(input));
    const enforced = enforcePlan(checked.weeks, input.rules, weeklyMinutes);
    if (!enforced.ok) return enforced;
    const anchors = new Map(input.roles.map((d) => [d.role.slug, anchorsOf(d)]));
    const plan: PlanFile = {
      start: input.start, weekly_minutes: weeklyMinutes, rules: input.rules, generated: input.generated, generated_with: setting, note: checked.note,
      layers: checked.layers.map((l) => ({ ...l, rounds: anchors.get(l.id) ?? [] })), weeks: enforced.weeks, readiness: checked.readiness,
    };
    return { ok: true, plan, trimmed: enforced.trimmed, checks: { dropped: checked.dropped, cleared: checked.cleared } };
  }
  return { setting: () => job.setting(), draft };
}
