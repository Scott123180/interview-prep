import type { Rubric, TranscriptEntry } from '@interview-prep/shared';
import type { PromptLoader } from '../ai/index.ts';
import { companyValuesText } from './companyValues.ts';
import { codingRequest } from './codingReview.ts';
import { designRequest } from './designReview.ts';
import type { AnsweredQuestion, GradingContext } from './context.ts';
import { storyText } from './storyPoints.ts';

export const GRADER_PROMPT_ID = 'grader/system';
const SESSION_PROMPT_ID = 'grader/session';

const bullets = (items: readonly string[], none: string) => (items.length > 0 ? items.map((s) => `- ${s}`).join('\n') : `- ${none}`);

/** The rubric as plain text, with only the target level's expectation (research R6). */
export function rubricText(rubric: Rubric, level: GradingContext['level']): string {
  const header = [`Rubric: ${rubric.name} (${rubric.id})`, rubric.description ?? ''].filter(Boolean).join('\n');
  const dimensions = rubric.dimensions.map((d) => {
    const expected = d.expectations?.[level.id] ?? "no level-specific expectation; hold the answer to the level's bar above.";
    return [`## ${d.id}: ${d.name}`, d.description, `Expected at ${level.name}: ${expected}`, 'Signals of a strong answer:', bullets(d.signals, '(none listed)')].join('\n');
  });
  return [header, ...dimensions].join('\n\n');
}

const SPEAKER: Record<TranscriptEntry['kind'], string> = { question: 'Interviewer', 'follow-up': 'Interviewer (follow-up)', answer: 'Candidate', closing: 'Interviewer', 'small-talk': 'Interviewer' };

/** Transcript lines as the grader reads them. */
export const entriesText = (entries: readonly TranscriptEntry[]) => entries.map((e) => `${SPEAKER[e.kind]}: ${e.text}`).join('\n\n');

/** Each answered question with what a good answer shows and its transcript. */
export function questionsText(answered: readonly AnsweredQuestion[]): string {
  return answered
    .map((q) => {
      const transcript = entriesText(q.entries);
      return [`## Question ${q.number} · ${q.title}`, 'What a good answer shows:', bullets(q.signals, '(none listed)'), 'Transcript:', transcript].join('\n\n');
    })
    .join('\n\n');
}

/** The grader's system prompt and request, from `prompts/grader/` (contracts/files.md). */
export function createGraderPrompts(prompts: PromptLoader) {
  return {
    system: () => prompts.render(GRADER_PROMPT_ID),
    request: async (ctx: GradingContext) =>
      prompts.render(SESSION_PROMPT_ID, {
        type_name: ctx.view.labels.type,
        level_name: ctx.level.name,
        level_summary: ctx.level.summary,
        persona_name: ctx.view.labels.persona,
        rubric: ctx.rubric ? rubricText(ctx.rubric, ctx.level) : '',
        company_values: companyValuesText(ctx.values),
        story: storyText(ctx.story),
        design: await designRequest(prompts, ctx.view.design),
        coding: await codingRequest(prompts, ctx.view.coding),
        questions: questionsText(ctx.answered),
      }),
  };
}
