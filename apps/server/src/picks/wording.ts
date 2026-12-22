import { durationText, PLAN_KIND_LABELS, ReasonsSchema } from '@interview-prep/shared';
import { z } from 'zod';
import { AiFailure, type AiRuntime } from '../ai/index.ts';
import type { PickContext } from './context.ts';
import { shortDay } from './reasons.ts';
import type { Ranked } from './score.ts';

/** The one coach call per refresh (research R4, D-197): reasons per numbered candidate, in the coach's order. */

export const COACH_PROMPT_ID = 'coach/picks-system';
const REQUEST_PROMPT_ID = 'coach/picks';
export const WORDING_TIMEOUT_MS = 120_000;

export const CoachAnswerSchema = z.object({
  picks: z.array(z.object({ number: z.number().int().min(1).max(3), reasons: ReasonsSchema })).min(1).max(3),
});
export type CoachAnswer = z.infer<typeof CoachAnswerSchema>;

function forText(c: Ranked, ctx: PickContext): string {
  if (c.layer === 'foundation') return 'the foundation (every role)';
  const company = ctx.roles.find((r) => r.slug === c.layer)?.company ?? c.layer;
  return c.round ? `${company} · ${c.round.name} on ${shortDay(c.round.date)}` : company;
}

/** The numbered candidates with their facts; nothing else from the library is sent. */
export function candidatesText(top: readonly Ranked[], ctx: PickContext): string {
  return top
    .map((c, i) => {
      const what = [PLAN_KIND_LABELS[c.kind], c.minutes ? durationText(c.minutes) : null, c.source === 'plan' ? 'from the plan' : null].filter(Boolean).join(' · ');
      return [`## ${i + 1}. ${c.title}`, `What: ${what}`, `For: ${forText(c, ctx)}`, 'Facts:', ...c.reasons.map((r) => `- ${r}`)].join('\n');
    })
    .join('\n\n');
}

/** The candidates in the coach's order with its reasons, or null when the answer is not a reordering of all of them. */
export function applyAnswer(answer: CoachAnswer, top: readonly Ranked[]): Ranked[] | null {
  const kept = answer.picks.filter((p) => p.number <= top.length);
  const numbers = new Set(kept.map((p) => p.number));
  if (kept.length !== top.length || numbers.size !== top.length) return null;
  return kept.map((p) => ({ ...top[p.number - 1]!, reasons: p.reasons }));
}

export function createWording(ai: AiRuntime) {
  const job = ai.forJob('coach');
  async function word(top: readonly Ranked[], ctx: PickContext): Promise<Ranked[]> {
    const [system, prompt] = await Promise.all([ai.prompts.render(COACH_PROMPT_ID), ai.prompts.render(REQUEST_PROMPT_ID, { today: shortDay(ctx.today), candidates: candidatesText(top, ctx) })]);
    const answer = await job.complete({ promptId: COACH_PROMPT_ID, system, prompt, schema: CoachAnswerSchema, timeoutMs: WORDING_TIMEOUT_MS });
    const worded = applyAnswer(answer, top);
    if (!worded) throw new AiFailure('invalid_output', (await job.setting()).provider, 'The coach did not answer each candidate exactly once.');
    return worded;
  }
  return { setting: () => job.setting(), word };
}
