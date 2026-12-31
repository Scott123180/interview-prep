import { z } from 'zod';
import { EffortSchema, FailureKindSchema, PROVIDER_IDS } from './aiApi.ts';
import { EntityIdSchema, LevelIdSchema, PushbackLevels } from './content.ts';
import { PersonaSchema } from './contentApi.ts';
import { DeliveryEntrySchema, MAX_START_MS, TimeToStartEntrySchema } from './delivery.ts';
import { CodingViewSchema, RunResultSchema } from './coding.ts';
import { DesignViewSchema } from './design.ts';
import { AnswerNoteSchema, CoachHintSchema } from './liveFeedback.ts';

/** Practice setup, live session view and turn events (specs/006-text-mock-interview/data-model.md). */

export const PushbackSchema = z.enum(PushbackLevels);
export type Pushback = z.infer<typeof PushbackSchema>;

/** `after-each` and `hints` only for conversation interviews (029, D-475). */
export const FEEDBACK_TIMINGS = ['end', 'after-each', 'hints'] as const;
export const FeedbackTimingSchema = z.enum(FEEDBACK_TIMINGS);
export type FeedbackTiming = z.infer<typeof FeedbackTimingSchema>;

export const PracticeSourceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('category'), subcategory: EntityIdSchema.optional() }),
  z.object({ kind: z.literal('collection'), collection: z.string().min(1) }),
  z.object({ kind: z.literal('question'), question: EntityIdSchema }),
  z.object({ kind: z.literal('random') }),
]);
export type PracticeSource = z.infer<typeof PracticeSourceSchema>;

export const QUESTION_COUNTS = [1, 3, 5] as const;
export const SESSION_MINUTES = [15, 35, 45, 60] as const;
export const SessionLengthSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('questions'), count: z.union(QUESTION_COUNTS.map((n) => z.literal(n))) }),
  z.object({ kind: z.literal('minutes'), minutes: z.union(SESSION_MINUTES.map((n) => z.literal(n))) }),
]);
export type SessionLength = z.infer<typeof SessionLengthSchema>;

/** The role a session is for, and optionally the round (011); absent means general practice. */
export const ROUND_MAX = 80;
export const PracticeRoleSchema = z.object({
  slug: EntityIdSchema,
  round: z.string().trim().min(1, 'Must not be empty.').max(ROUND_MAX, `Use at most ${ROUND_MAX} characters.`).optional(),
});
export type PracticeRole = z.infer<typeof PracticeRoleSchema>;

/** How the person answers (016): typing, or voice by push-to-talk or hands-free. */
export const ANSWER_MODES = ['typing', 'push-to-talk', 'hands-free'] as const;
export const AnswerBySchema = z.enum(ANSWER_MODES);
export type AnswerBy = z.infer<typeof AnswerBySchema>;

/** The loop a session is a round of (023): the loop file's id, this round's number and the round count. */
export const LOOP_MAX_ROUNDS = 8;
export const LoopLinkSchema = z
  .object({ id: EntityIdSchema, round: z.number().int().min(1).max(LOOP_MAX_ROUNDS), of: z.number().int().min(1).max(LOOP_MAX_ROUNDS) })
  .refine((l) => l.round <= l.of, { message: 'The round number must not be past the round count.', path: ['round'] });
export type LoopLink = z.infer<typeof LoopLinkSchema>;

export const PracticeSetupSchema = z.object({
  type: EntityIdSchema,
  level: LevelIdSchema,
  persona: EntityIdSchema,
  pushback: PushbackSchema,
  source: PracticeSourceSchema,
  length: SessionLengthSchema,
  feedback: FeedbackTimingSchema,
  role: PracticeRoleSchema.optional(),
  /** Absent means typing (sessions before 016). */
  answerBy: AnswerBySchema.optional(),
  /** Speak the interviewer's turns (017); absent means off (sessions before 017). */
  interviewerVoice: z.boolean().optional(),
  /** The story this session rehearses (019); absent for other sessions. */
  story: z.object({ slug: EntityIdSchema }).optional(),
  /** The full loop this session is a round of (023); set only by the loop service. */
  loop: LoopLinkSchema.optional(),
  /** Open with a small-talk warm-up before question 1 (028); absent means off. */
  smallTalk: z.boolean().optional(),
});
export type PracticeSetup = z.infer<typeof PracticeSetupSchema>;

/** Categories whose live screen arrives in a later milestone (FR-002); system design arrived in 020. */
/** Interview types that arrive in a later milestone, by id; none since coding rounds (021). */
export const LATER_TYPES: Readonly<Record<string, string>> = {};
export const MAX_FOLLOW_UPS = 2;
export const MAX_ANSWER_LENGTH = 20_000;
export const MAX_SCRATCHPAD_LENGTH = 100_000;

/** One question per started 10 minutes, or the chosen count (D-083). */
export function plannedQuestionCount(length: SessionLength): number {
  return length.kind === 'questions' ? length.count : Math.ceil(length.minutes / 10);
}

export function timeLimitMs(length: SessionLength): number | null {
  return length.kind === 'minutes' ? length.minutes * 60_000 : null;
}

/** Small talk (028): the conversation interviews it may open, and the most replies before question 1. */
export const SMALL_TALK_TYPES: readonly string[] = ['behavioral', 'people-management', 'open-ended'];
export const SMALL_TALK_MAX_REPLIES = 2;
export const allowsSmallTalk = (type: string) => SMALL_TALK_TYPES.includes(type);
export const SMALL_TALK_UNAVAILABLE = 'Small talk is offered before behavioral, people management and open-ended interviews.';

/** Notes after each answer and live coach hints (029): the same conversation interviews (D-475). */
export const allowsLiveFeedback = (type: string) => SMALL_TALK_TYPES.includes(type);
export const LIVE_FEEDBACK_REFUSED = 'After each answer and live coach hints are for behavioral, people management and open-ended interviews.';
/** Why a setup cannot pick "After each answer" or "Live coach hints"; undefined when it can. */
export function liveFeedbackUnavailable(type: string, loop: boolean): string | undefined {
  if (loop) return 'A full loop is graded at the end, like a real interview day.';
  if (type === 'coding') return 'Coding rounds have their own hint ladder.';
  return allowsLiveFeedback(type) ? undefined : 'Design rounds are graded at the end.';
}

export const SPEAKERS = ['interviewer', 'you'] as const;
/** `small-talk`: an interviewer line of the warm-up (028); the candidate's warm-up replies are answers at question 0. */
export const ENTRY_KINDS = ['question', 'follow-up', 'answer', 'closing', 'small-talk'] as const;
export const TranscriptEntrySchema = z
  .object({
    speaker: z.enum(SPEAKERS),
    kind: z.enum(ENTRY_KINDS),
    /** 0 = the small talk before question 1 (028); null = the closing. */
    question: z.number().int().min(0).nullable(),
    text: z.string().min(1),
  })
  .refine((e) => (e.kind === 'answer') === (e.speaker === 'you'), { message: 'Only the candidate answers; only the interviewer asks or closes.', path: ['kind'] })
  .refine((e) => (e.kind === 'closing') === (e.question === null), { message: 'Only the closing has no question number.', path: ['question'] })
  .refine((e) => (e.kind === 'small-talk') === (e.question === 0 && e.speaker === 'interviewer'), { message: 'Question 0 holds only the small talk and the replies to it.', path: ['question'] });
export type TranscriptEntry = z.infer<typeof TranscriptEntrySchema>;

/** An answer to an interview question: small-talk replies (question 0) do not count (028). */
export const isInterviewAnswer = (e: Pick<TranscriptEntry, 'kind' | 'question'>) => e.kind === 'answer' && e.question !== null && e.question > 0;

export const AiUsedSchema = z.object({ provider: z.enum([...PROVIDER_IDS, 'fake']), model: z.string(), effort: EffortSchema });
export type AiUsedInfo = z.infer<typeof AiUsedSchema>;

export const SESSION_STATUSES = ['active', 'completed', 'ended-early', 'interrupted'] as const;
export const SessionStatusSchema = z.enum(SESSION_STATUSES);
export type SessionStatus = z.infer<typeof SessionStatusSchema>;

export const SESSION_PHASES = ['interviewer', 'answer', 'done'] as const;
export type SessionPhase = (typeof SESSION_PHASES)[number];

/** `detail`: the technical reason, for a bug report (026, grading failures only). */
export const TurnFailureSchema = z.object({ kind: FailureKindSchema, message: z.string(), detail: z.string().max(500).optional() });
export type TurnFailure = z.infer<typeof TurnFailureSchema>;

export const SessionViewSchema = z.object({
  id: z.string(),
  file: z.string(),
  setup: PracticeSetupSchema,
  /** `role`: the company of the role the session is for (011); `story`: the rehearsed story's title (019). */
  labels: z.object({ type: z.string(), level: z.string(), persona: z.string(), role: z.string().optional(), story: z.string().optional() }),
  ai: AiUsedSchema,
  status: SessionStatusSchema,
  paused: z.boolean(),
  phase: z.enum(SESSION_PHASES),
  busy: z.boolean(),
  questionNumber: z.number().int().min(0),
  questionCount: z.number().int().min(0),
  followUpsAsked: z.number().int().min(0).max(MAX_FOLLOW_UPS),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  elapsedMs: z.number().int().min(0),
  remainingMs: z.number().int().min(0).nullable(),
  transcript: z.array(TranscriptEntrySchema),
  questions: z.array(z.object({ id: z.string(), title: z.string() })),
  scratchpad: z.string(),
  failure: TurnFailureSchema.nullable(),
  /** Delivery of each voice answer (016); absent or empty when every answer was typed. */
  delivery: z.array(DeliveryEntrySchema).optional(),
  /** Time to start answering, per answer (026); absent or empty when none was measured. */
  timeToStart: z.array(TimeToStartEntrySchema).optional(),
  /** The phases, diagram text and notes of a system design session (020); absent for other types. */
  design: DesignViewSchema.optional(),
  /** The problem, code, phases, hints and runs of a coding session (021); absent for other types. */
  coding: CodingViewSchema.optional(),
  /** Notes after each answer (029); absent or empty when none was given. */
  answerNotes: z.array(AnswerNoteSchema).optional(),
  /** Coach hints given during questions (029); absent or empty when none was used. */
  coachHints: z.array(CoachHintSchema).optional(),
});
export type SessionView = z.infer<typeof SessionViewSchema>;

/** POST /api/sessions/:id/coach-hints (029); `hint` is null for an automatic request the question already had. */
export const CoachHintResponseSchema = z.object({ hint: CoachHintSchema.nullable(), session: SessionViewSchema });
export type CoachHintResponse = z.infer<typeof CoachHintResponseSchema>;
/** POST /api/sessions/:id/answer-notes (029). */
export const AnswerNoteResponseSchema = z.object({ note: AnswerNoteSchema, session: SessionViewSchema });
export type AnswerNoteResponse = z.infer<typeof AnswerNoteResponseSchema>;

/** POST /api/sessions/:id/run (021). */
export const RunResponseSchema = z.object({ result: RunResultSchema, session: SessionViewSchema });
export type RunResponse = z.infer<typeof RunResponseSchema>;
/** POST /api/sessions/:id/hints (021). */
export const HintResponseSchema = z.object({
  hint: z.object({ rung: z.number().int().min(1), atMs: z.number().int().min(0), text: z.string(), source: z.enum(['prepared', 'tailored']) }),
  note: z.string().nullable(),
  session: SessionViewSchema,
});
export type HintResponse = z.infer<typeof HintResponseSchema>;

/** One NDJSON line of POST /api/sessions/:id/turns. */
export const TurnEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({ type: z.literal('done'), session: SessionViewSchema }),
  z.object({ type: z.literal('failure'), failure: TurnFailureSchema, session: SessionViewSchema }),
]);
export type TurnEvent = z.infer<typeof TurnEventSchema>;

export const TurnRequestSchema = z
  .object({
    answer: z.string().trim().min(1, 'Type an answer first.').max(MAX_ANSWER_LENGTH, `Answers are limited to ${MAX_ANSWER_LENGTH.toLocaleString('en')} characters.`).optional(),
    /** The held voice recording this answer came from (016). */
    recording: z.string().min(1).max(64).optional(),
    /** Milliseconds from the delivered question to the start of the answer, as the browser measured it (026). */
    startMs: z.number().int().min(0).max(MAX_START_MS).optional(),
  })
  .refine((r) => r.recording === undefined || r.answer !== undefined, { message: 'Send the reviewed text with the recording.', path: ['answer'] })
  .refine((r) => r.startMs === undefined || r.answer !== undefined, { message: 'Send the answer with its time to start.', path: ['startMs'] });
export type TurnRequest = z.infer<typeof TurnRequestSchema>;

export const ScratchpadRequestSchema = z.object({ text: z.string().max(MAX_SCRATCHPAD_LENGTH, `The scratchpad is limited to ${MAX_SCRATCHPAD_LENGTH.toLocaleString('en')} characters.`) });
export const ScratchpadSavedSchema = z.object({ savedAt: z.string() });

/** GET /api/personas */
export const PersonaListSchema = z.object({ personas: z.array(PersonaSchema) });
export type PersonaList = z.infer<typeof PersonaListSchema>;
