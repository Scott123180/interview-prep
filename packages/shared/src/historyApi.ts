import { z } from 'zod';
import { HIRING_SIGNALS, HighlightSchema, HiringSignalSchema } from './feedback.ts';
import { LoopLinkSchema, SessionStatusSchema, TranscriptEntrySchema } from './practiceApi.ts';

/** Session record, filters, search and attempts (specs/008-history/data-model.md). */

export const GRADING_FILTERS = ['graded', 'not-graded', ...HIRING_SIGNALS] as const;
export type GradingFilter = (typeof GRADING_FILTERS)[number];
export const MAX_SEARCH_LENGTH = 200;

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
});
export type HistoryQuery = z.infer<typeof HistoryQuerySchema>;
export const HISTORY_QUERY_KEYS = ['type', 'subcategory', 'persona', 'role', 'grading', 'from', 'to', 'q'] as const satisfies readonly (keyof HistoryQuery)[];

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
});
export type HistoryEntry = z.infer<typeof HistoryEntrySchema>;

export const HistoryOptionsSchema = z.object({
  types: z.array(NamedSchema),
  subcategories: z.array(NamedSchema.extend({ type: z.string() })),
  personas: z.array(NamedSchema),
  roles: z.array(NamedSchema),
});
export type HistoryOptions = z.infer<typeof HistoryOptionsSchema>;

export const HistoryListSchema = z.object({
  sessions: z.array(HistoryEntrySchema),
  total: z.number().int().min(0),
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
});
export type Attempt = z.infer<typeof AttemptSchema>;

export const AttemptListSchema = z.object({ attempts: z.array(AttemptSchema) });
export type AttemptList = z.infer<typeof AttemptListSchema>;

export const SessionDeletedSchema = z.object({ deleted: z.string() });
export type SessionDeleted = z.infer<typeof SessionDeletedSchema>;
