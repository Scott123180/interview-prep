import { z } from 'zod';
import { CoachModeSchema } from './coach.ts';
import { HIRING_SIGNALS, HighlightSchema, HiringSignalSchema } from './feedback.ts';
import { LoopLinkSchema, SessionStatusSchema, TranscriptEntrySchema } from './practiceApi.ts';
import { LanguageSchema } from './codingLanguages.ts';
import { SoloResultSchema } from './solo.ts';

/** Session record, filters, search and attempts (specs/008-history/data-model.md). */

export const GRADING_FILTERS = ['graded', 'not-graded', ...HIRING_SIGNALS] as const;
export type GradingFilter = (typeof GRADING_FILTERS)[number];
export const MAX_SEARCH_LENGTH = 200;
/** The Type filter's value for coach conversations (030, D-486); never a taxonomy category. */
export const COACH_CHATS_TYPE = 'coach-chats';
/** The Plan filter (030, D-488): sessions that counted for the plan, or one plan week. */
export const PLAN_FILTER = /^(counted|[1-9]|1[0-2])$/;

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** An optional text value; empty means absent. */
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), schema.optional());
/** An optional value that is dropped (not refused) when malformed, as a hand-edited URL may be. */
const lenient = <T extends z.ZodType>(schema: T) => optional(schema).catch(undefined);

export const HistoryQuerySchema = z.object({
  type: optional(z.string()),
  subcategory: optional(z.string()),
  persona: optional(z.string()),
  role: optional(z.string()),
  grading: lenient(z.enum(GRADING_FILTERS)),
  from: lenient(z.string().regex(DAY)),
  to: lenient(z.string().regex(DAY)),
  q: optional(z.string().transform((s) => s.trim().slice(0, MAX_SEARCH_LENGTH))),
  plan: lenient(z.string().regex(PLAN_FILTER)),
});
export type HistoryQuery = z.infer<typeof HistoryQuerySchema>;
/** The filters as strings, the way the server parses them or the address holds them. */
type QueryValues = Partial<Record<keyof HistoryQuery, string | undefined>>;

/** Sessions are left out entirely for Type "Coach chats" (030, D-486). */
export const sessionsExcluded = (query: QueryValues) => query.type === COACH_CHATS_TYPE;

/** Coach chats are left out entirely by any session-only filter, and by "Counted for the plan" (030, D-486, D-488). */
export function chatsExcluded(query: QueryValues): boolean {
  // A chat never counts for the plan, even under Type "Coach chats" (data-model.md Filter rules).
  if (query.plan === 'counted') return true;
  if (query.type === COACH_CHATS_TYPE) return false;
  return [query.type, query.subcategory, query.persona, query.role, query.grading].some((v) => Boolean(v));
}

export const HISTORY_QUERY_KEYS = ['type', 'subcategory', 'persona', 'role', 'grading', 'from', 'to', 'q', 'plan'] as const satisfies readonly (keyof HistoryQuery)[];

const NamedSchema = z.object({ id: z.string(), name: z.string() });
export type Named = z.infer<typeof NamedSchema>;

export const REPORT_STATES = ['none', 'ready', 'invalid'] as const;
export const ReportSummarySchema = z.object({ state: z.enum(REPORT_STATES), signal: HiringSignalSchema.nullable() });
export type ReportSummary = z.infer<typeof ReportSummarySchema>;

export const SearchMatchSchema = z.object({
  text: z.string(),
  marks: z.array(z.object({ start: z.number().int().min(0), end: z.number().int().min(0) })),
});
export type SearchMatch = z.infer<typeof SearchMatchSchema>;

/** A solo coding attempt in History and in a question's attempts (036). */
export const SoloSummarySchema = z.object({ problem: z.string(), result: SoloResultSchema, language: LanguageSchema, timeMs: z.number().int().min(0), hints: z.number().int().min(0) });
export type SoloSummary = z.infer<typeof SoloSummarySchema>;

export const HistoryEntrySchema = z.object({
  id: z.string(),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  status: SessionStatusSchema,
  type: NamedSchema,
  level: NamedSchema,
  persona: NamedSchema,
  questionCount: z.number().int().min(0),
  durationMs: z.number().int().min(0).nullable(),
  report: ReportSummarySchema,
  match: SearchMatchSchema.nullable(),
  /** The role the session was for (011): its slug and company, or the slug when the role is gone. */
  role: NamedSchema.nullable(),
  round: z.string().nullable(),
  /** The full loop the session is a round of (023). */
  loop: LoopLinkSchema.nullable(),
  /** The plan week holding the session's local start day (030); null without a plan or outside it. */
  planWeek: z.number().int().min(1).nullable().default(null),
  /** Plan items the plan marks done by this session (030). */
  planItems: z.array(z.object({ id: z.string(), title: z.string() })).default([]),
  /** A solo coding attempt (036): the problem, the result in place of an interview status. */
  solo: SoloSummarySchema.nullable().default(null),
});
export type HistoryEntry = z.infer<typeof HistoryEntrySchema>;

export const HistoryOptionsSchema = z.object({
  types: z.array(NamedSchema),
  subcategories: z.array(NamedSchema.extend({ type: z.string() })),
  personas: z.array(NamedSchema),
  roles: z.array(NamedSchema),
});
export type HistoryOptions = z.infer<typeof HistoryOptionsSchema>;

/** One coach conversation as History lists it (030, data-model.md CoachChatEntry). */
export const CoachChatEntrySchema = z.object({
  id: z.string(),
  title: z.string(),
  mode: CoachModeSchema,
  modeName: z.string(),
  startedAt: z.string(),
  messageCount: z.number().int().min(0),
  /** Summaries of the conversation's applied plan proposals, in file order. */
  planChanges: z.array(z.string()),
  planWeek: z.number().int().min(1).nullable(),
  match: SearchMatchSchema.nullable(),
});
export type CoachChatEntry = z.infer<typeof CoachChatEntrySchema>;

export const PlanSpanSchema = z.object({ start: z.string(), weeks: z.number().int().min(1) });
export type PlanSpan = z.infer<typeof PlanSpanSchema>;

export const HistoryListSchema = z.object({
  sessions: z.array(HistoryEntrySchema),
  total: z.number().int().min(0),
  /** Coach conversations (030), filtered like the sessions. */
  chats: z.array(CoachChatEntrySchema).default([]),
  /** Readable coach conversations in the library. */
  chatTotal: z.number().int().min(0).default(0),
  /** The current plan's span, for plan-week headings and the Plan filter. */
  plan: PlanSpanSchema.nullable().default(null),
  options: HistoryOptionsSchema,
  issues: z.array(z.object({ file: z.string(), field: z.string(), message: z.string() })),
  library: z.boolean(),
});
export type HistoryList = z.infer<typeof HistoryListSchema>;

export const AttemptReviewSchema = z.object({
  score: z.number().int().min(1).max(5),
  comment: z.string(),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  highlights: z.array(HighlightSchema),
});
export type AttemptReview = z.infer<typeof AttemptReviewSchema>;

export const AttemptSchema = z.object({
  sessionId: z.string(),
  number: z.number().int().min(1),
  title: z.string(),
  startedAt: z.string(),
  status: SessionStatusSchema,
  type: NamedSchema,
  level: NamedSchema,
  persona: NamedSchema,
  report: ReportSummarySchema,
  entries: z.array(TranscriptEntrySchema),
  review: AttemptReviewSchema.nullable(),
  /** Kept answer audio (017): the index into `entries` and the file in the session's audio folder. */
  recordings: z.array(z.object({ entry: z.number().int().min(0), file: z.string() })).default([]),
  /** A solo coding attempt (036): opens read-only from History. */
  solo: SoloSummarySchema.nullable().default(null),
});
export type Attempt = z.infer<typeof AttemptSchema>;

export const AttemptListSchema = z.object({ attempts: z.array(AttemptSchema) });
export type AttemptList = z.infer<typeof AttemptListSchema>;

export const SessionDeletedSchema = z.object({ deleted: z.string() });
export type SessionDeleted = z.infer<typeof SessionDeletedSchema>;
