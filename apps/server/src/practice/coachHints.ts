import { type CoachHint, CoachHintAnswerSchema, cutText, HINT_DRAFT_MAX, HINT_STORIES_MAX, HINT_TEXT_MAX } from '@interview-prep/shared';
import type { JobAi, PromptLoader } from '../ai/index.ts';
import type { HintContext } from './liveSession.ts';

/** One request through the coach job for a hint during a live interview (029, D-344 pattern). */
export const LIVE_HINT_PROMPT_ID = 'coach/live-hint';
const HINT_TIMEOUT_MS = 60_000;
const RESULT_MAX = 200;
const SYSTEM = 'You are a concise interview coach. Answer only with the JSON the schema asks for.';
const REHEARSAL = '\nThe candidate is rehearsing the story below: suggest it and help them tell it well.';

/** A finished story as the coach reads it: no body beyond the result (FR-013). */
export interface HintStory {
  slug: string;
  title: string;
  competencies: string[];
  result: string;
  lastRehearsed?: string | null;
}

export interface HintRequest {
  typeName: string;
  levelName: string;
  context: HintContext;
  stories: readonly HintStory[];
  draft?: string | undefined;
  rehearsal?: boolean;
  auto: boolean;
}

const orNothing = (text: string) => (text.trim() ? text : '(nothing yet)');

/** Most recently rehearsed first, at most HINT_STORIES_MAX (research R3). */
function storiesText(stories: readonly HintStory[]): string {
  if (stories.length === 0) return '(no stories in the story bank)';
  const ordered = [...stories].sort((a, b) => (b.lastRehearsed ?? '').localeCompare(a.lastRehearsed ?? '')).slice(0, HINT_STORIES_MAX);
  return ordered.map((s) => `- ${s.slug} · ${s.title} · ${s.competencies.join(', ') || 'no competencies'} · Result: ${cutText(s.result.replace(/\s+/g, ' ').trim(), RESULT_MAX) || '(none written)'}`).join('\n');
}

function promptVariables(request: HintRequest): Record<string, string> {
  const { context } = request;
  const interviewer = context.entries.findLast((e) => e.speaker === 'interviewer')?.text ?? context.question.text;
  const answers = context.entries.filter((e) => e.speaker === 'you').map((e) => e.text).join('\n\n');
  return {
    type_name: request.typeName,
    level_name: request.levelName,
    question: `${context.question.title}: ${context.question.text}`,
    interviewer,
    answers: orNothing(answers),
    draft: orNothing((request.draft ?? '').slice(0, HINT_DRAFT_MAX)),
    stories: storiesText(request.stories),
    rehearsal: request.rehearsal ? REHEARSAL : '',
  };
}

/** Coach hints (029): the prompt from the live question and the story bank, the answer checked against the stories listed. */
export function createCoachHints(deps: { coach: Pick<JobAi, 'complete'>; prompts: PromptLoader }) {
  async function give(request: HintRequest): Promise<CoachHint> {
    const prompt = await deps.prompts.render(LIVE_HINT_PROMPT_ID, promptVariables(request));
    const answer = await deps.coach.complete({ promptId: LIVE_HINT_PROMPT_ID, system: SYSTEM, prompt, schema: CoachHintAnswerSchema, timeoutMs: HINT_TIMEOUT_MS });
    // Only a story the coach was shown counts: an invented id is dropped (spec edge cases).
    const story = request.stories.find((s) => s.slug === answer.story.trim());
    return { question: request.context.number, atMs: request.context.elapsedMs, text: cutText(answer.hint, HINT_TEXT_MAX), story: story ? { slug: story.slug, title: story.title } : null, auto: request.auto };
  }
  return { give };
}
