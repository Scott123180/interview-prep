import { type ReportSmallTalk, type Rubric, SMALL_TALK_LIMITS, SMALL_TALK_RUBRIC, type SessionView, type SmallTalkGrade, SmallTalkGradeSchema, type TranscriptEntry } from '@interview-prep/shared';
import { isAiFailure, type JobAi, type PromptLoader } from '../ai/index.ts';

/** The small-talk rating (028, research R5): a separate grader request, never part of the main grade. */
export const SMALL_TALK_PROMPT_ID = 'grader/small-talk';
const SYSTEM_PROMPT_ID = 'grader/small-talk-system';
/** The same limit as the main grade (D-094); it runs alongside it. */
const RATING_TIMEOUT_MS = 300_000;
const NO_RUBRIC = 'No small-talk rubric found. Add rubrics/small-talk.yaml to your library.';

export interface SmallTalkContext {
  /** The small-talk lines and replies (question 0). */
  entries: TranscriptEntry[];
  rubric: Rubric | undefined;
  personaName: string;
}

/** What rating the small talk needs; undefined when the candidate gave no small-talk reply. */
export function smallTalkContext(view: SessionView, rubrics: readonly Rubric[]): SmallTalkContext | undefined {
  const entries = view.transcript.filter((e) => e.question === 0);
  if (!entries.some((e) => e.kind === 'answer')) return undefined;
  return { entries, rubric: rubrics.find((r) => r.id === SMALL_TALK_RUBRIC), personaName: view.labels.persona };
}

const bullets = (items: readonly string[]) => (items.length > 0 ? items.map((s) => `- ${s}`).join('\n') : '- (none listed)');

function rubricText(rubric: Rubric): string {
  const dimensions = rubric.dimensions.map((d) => [`## ${d.id}: ${d.name}`, d.description, 'Signals of good small talk:', bullets(d.signals)].join('\n'));
  return [`Rubric: ${rubric.name} (${rubric.id})`, ...dimensions].join('\n\n');
}

const transcriptText = (entries: readonly TranscriptEntry[]) => entries.map((e) => `${e.speaker === 'you' ? 'Candidate' : 'Interviewer'}: ${e.text}`).join('\n\n');

/** The rating from the grader's answer: known dimensions in rubric order, the mean to one decimal, text trimmed. */
export function smallTalkReport(rubric: Rubric, grade: SmallTalkGrade): ReportSmallTalk {
  const dimensions = rubric.dimensions.flatMap((d) => {
    const scored = grade.dimensions.find((g) => g.id === d.id);
    return scored ? [{ id: d.id, name: d.name, score: scored.score, comment: scored.comment.slice(0, SMALL_TALK_LIMITS.comment) }] : [];
  });
  if (dimensions.length === 0) return { failure: "The rating named none of the small-talk rubric's dimensions." };
  const mean = dimensions.reduce((sum, d) => sum + d.score, 0) / dimensions.length;
  return {
    rubric: { id: rubric.id, name: rubric.name },
    rating: Math.round(mean * 10) / 10,
    dimensions,
    summary: grade.summary.slice(0, SMALL_TALK_LIMITS.summary),
    tip: grade.tip.slice(0, SMALL_TALK_LIMITS.tip),
  };
}

type Grader = Pick<JobAi, 'complete'>;

async function ask(grader: Grader, request: { system: string; prompt: string }): Promise<SmallTalkGrade> {
  const call = () => grader.complete({ promptId: SMALL_TALK_PROMPT_ID, ...request, schema: SmallTalkGradeSchema, timeoutMs: RATING_TIMEOUT_MS });
  try {
    return await call();
  } catch (error) {
    // An unusable answer is asked for once more, as for the main grade (D-442).
    if (!isAiFailure(error) || error.kind !== 'invalid_output') throw error;
    return call();
  }
}

/** Rate the small talk; never rejects: a failure becomes its reason (FR-018). */
export async function rateSmallTalk(grader: Grader, prompts: PromptLoader, ctx: SmallTalkContext): Promise<ReportSmallTalk> {
  const { rubric } = ctx;
  if (!rubric) return { failure: NO_RUBRIC };
  try {
    const [system, prompt] = await Promise.all([
      prompts.render(SYSTEM_PROMPT_ID),
      prompts.render(SMALL_TALK_PROMPT_ID, { persona_name: ctx.personaName, rubric: rubricText(rubric), transcript: transcriptText(ctx.entries) }),
    ]);
    return smallTalkReport(rubric, await ask(grader, { system, prompt }));
  } catch (error) {
    if (isAiFailure(error)) return { failure: error.userMessage };
    console.error('Rating the small talk failed', error);
    return { failure: `The small talk could not be rated: ${error instanceof Error ? error.message : String(error)}` };
  }
}
