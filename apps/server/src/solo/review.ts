import { type CodingProblemView, type Language, LANGUAGE_NAMES, type RunResult, type SoloReviewAnswer, SoloReviewAnswerSchema } from '@interview-prep/shared';
import type { JobAi, PromptLoader } from '../ai/index.ts';
import { numberedCode, problemText, resultsText } from '../practice/index.ts';

/** Review my solution (036, FR-031, research R8): one grader-job call, on request only. */
export const REVIEW_PROMPT_ID = 'grader/solo-review';
const REVIEW_TIMEOUT_MS = 300_000;
const SYSTEM = "You review a candidate's own practice code. Answer only with the JSON the schema asks for.";

export interface ReviewInput {
  problem: CodingProblemView;
  language: Language;
  code: string;
  run: RunResult | null;
  complexity: { time: string; space: string } | undefined;
}

/** Comments on lines the code does not have are dropped. */
function keepLines(answer: SoloReviewAnswer, code: string): SoloReviewAnswer {
  const lines = code.split('\n').length;
  return { ...answer, comments: answer.comments.filter((c) => c.line <= lines) };
}

export async function reviewCode(grader: Pick<JobAi, 'complete'>, prompts: PromptLoader, input: ReviewInput): Promise<SoloReviewAnswer> {
  const prompt = await prompts.render(REVIEW_PROMPT_ID, {
    problem: problemText(input.problem),
    language: LANGUAGE_NAMES[input.language],
    code: numberedCode(input.code),
    results: input.run ? resultsText(input.run) : 'No tests run yet.',
    complexity: input.complexity ? `time ${input.complexity.time}, space ${input.complexity.space}` : 'not given',
  });
  const answer = await grader.complete({ promptId: REVIEW_PROMPT_ID, system: SYSTEM, prompt, schema: SoloReviewAnswerSchema, timeoutMs: REVIEW_TIMEOUT_MS });
  return keepLines(answer, input.code);
}
