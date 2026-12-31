import { z } from 'zod';
import type { TranscriptEntry } from './practiceApi.ts';

/** Notes after each answer and coach hints during a live interview (specs/029-live-feedback-and-hints/data-model.md). */

export const ANSWER_NOTE_MAX = 300;
export const HINT_TEXT_MAX = 600;
export const MAX_HINTS_PER_QUESTION = 3;
/** Characters of the draft and of each story's result sent to the coach (research R3). */
export const HINT_DRAFT_MAX = 4000;
export const HINT_STORIES_MAX = 40;
const MAX_REQUEST_DRAFT = 20_000;

const Text = z.string().trim().min(1);

/** A short graded note on one interview answer (029, FR-006). */
export const AnswerNoteSchema = z.object({
  /** The nth candidate entry of the transcript (the numbering of delivery and time to start). */
  answer: z.number().int().min(1),
  question: z.number().int().min(1),
  score: z.number().int().min(1).max(5),
  text: Text.max(ANSWER_NOTE_MAX),
});
export type AnswerNote = z.infer<typeof AnswerNoteSchema>;
/** `session.md` front matter `answer_notes` uses the same keys. */
export const AnswerNoteFileSchema = AnswerNoteSchema;

export const HintStorySchema = z.object({ slug: z.string().min(1), title: Text });

/** A hint the coach gave during a question (029, FR-014). */
export const CoachHintSchema = z.object({
  question: z.number().int().min(1),
  atMs: z.number().int().min(0),
  text: Text.max(HINT_TEXT_MAX),
  story: HintStorySchema.nullable(),
  auto: z.boolean(),
});
export type CoachHint = z.infer<typeof CoachHintSchema>;

/** `session.md` front matter `coach_hints`. */
export const CoachHintFileSchema = z.object({
  question: z.number().int().min(1),
  at_ms: z.number().int().min(0),
  text: Text.max(HINT_TEXT_MAX),
  story: HintStorySchema.optional(),
  auto: z.boolean().default(false),
});
export type CoachHintFile = z.infer<typeof CoachHintFileSchema>;

export const coachHintToFile = (h: CoachHint): CoachHintFile => ({ question: h.question, at_ms: h.atMs, text: h.text, ...(h.story ? { story: h.story } : {}), auto: h.auto });
export const coachHintFromFile = (h: CoachHintFile): CoachHint => ({ question: h.question, atMs: h.at_ms, text: h.text, story: h.story ?? null, auto: h.auto });

/** The grader's answer for a note (AI output): minimums only, the text is cut in code (D-442). */
export const AnswerNoteGradeSchema = z.object({ score: z.number().int().min(1).max(5), note: Text });
/** The coach's answer for a hint (AI output): `story` is a listed story id or "" (research R3). */
export const CoachHintAnswerSchema = z.object({ hint: Text, story: z.string() });

/** POST /api/sessions/:id/coach-hints */
export const CoachHintRequestSchema = z.object({
  /** Offered automatically when a question is asked (the `hints` timing). */
  auto: z.boolean().optional(),
  /** The typed draft or the transcript in review. */
  draft: z.string().max(MAX_REQUEST_DRAFT, `The draft is limited to ${MAX_REQUEST_DRAFT.toLocaleString('en')} characters.`).optional(),
});
export type CoachHintRequest = z.infer<typeof CoachHintRequestSchema>;

/** POST /api/sessions/:id/answer-notes */
export const AnswerNoteRequestSchema = z.object({ answer: z.number().int().min(1) });

/** The answer number of the candidate entry at `index` of the transcript. */
export function answerNumberAt(entries: readonly Pick<TranscriptEntry, 'speaker'>[], index: number): number {
  return entries.slice(0, index + 1).filter((e) => e.speaker === 'you').length;
}

export const hintsFor = (hints: readonly CoachHint[], question: number) => hints.filter((h) => h.question === question);
