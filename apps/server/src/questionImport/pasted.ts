import { findQuote, PastedQuestionsAnswerSchema, type Taxonomy } from '@interview-prep/shared';
import type { AiRuntime, AiUsed } from '../ai/index.ts';
import type { FoundEntry } from './preview.ts';

export const QUESTIONS_PROMPT_ID = 'extraction/questions-system';
const REQUEST_PROMPT_ID = 'extraction/questions-text';
const TIMEOUT_MS = 120_000;

/** The taxonomy as prompt lines: `- id (Name): sub (Name), …`. */
export const taxonomyText = (taxonomy: Pick<Taxonomy, 'categories'>) =>
  taxonomy.categories.map((c) => `- ${c.id} (${c.name}): ${c.subcategories.map((s) => `${s.id} (${s.name})`).join(', ')}`).join('\n');

export interface FoundQuestions {
  entries: FoundEntry[];
  /** Questions left out because their quote is not in the text. */
  dropped: number;
  ai: AiUsed;
}

/** One `extraction` call for pasted text (D-145); every kept question is quoted from the text. Throws AiFailure. */
export async function extractQuestions(ai: AiRuntime, text: string, taxonomy: Pick<Taxonomy, 'categories'>): Promise<FoundQuestions> {
  const job = ai.forJob('extraction');
  const [system, prompt, setting] = await Promise.all([
    ai.prompts.render(QUESTIONS_PROMPT_ID),
    ai.prompts.render(REQUEST_PROMPT_ID, { taxonomy: taxonomyText(taxonomy), text }),
    job.setting(),
  ]);
  const answer = await job.complete({ promptId: QUESTIONS_PROMPT_ID, system, prompt, schema: PastedQuestionsAnswerSchema, timeoutMs: TIMEOUT_MS });
  const kept = answer.questions.filter((q) => findQuote(text, q.quote) !== undefined);
  const entries = kept.map((q) => ({ text: q.text, category: q.category ?? undefined, subcategory: q.subcategory ?? undefined, tags: q.tags }));
  return { entries, dropped: answer.questions.length - kept.length, ai: setting };
}
