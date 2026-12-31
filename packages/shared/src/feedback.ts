import { z } from 'zod';
import { LanguageSchema } from './coding.ts';
import { EntityIdSchema } from './content.ts';
import { AiUsedSchema, SessionViewSchema, TurnFailureSchema } from './practiceApi.ts';

/** Grading, the report file and the feedback API (specs/007-feedback-report/data-model.md). */

export const HIRING_SIGNALS = ['strong-no', 'no', 'lean-no', 'lean-hire', 'hire', 'strong-hire'] as const;
export const HiringSignalSchema = z.enum(HIRING_SIGNALS);
export type HiringSignal = z.infer<typeof HiringSignalSchema>;
export const HIRING_SIGNAL_LABELS: Readonly<Record<HiringSignal, string>> = {
  'strong-no': 'Strong no',
  no: 'No',
  'lean-no': 'Lean no',
  'lean-hire': 'Lean hire',
  hire: 'Hire',
  'strong-hire': 'Strong hire',
};

export const HIGHLIGHT_KINDS = ['strong', 'vague', 'filler'] as const;
export type HighlightKind = (typeof HIGHLIGHT_KINDS)[number];

export const GRADING_STEPS = ['preparing', 'grading', 'checking', 'saving'] as const;
/** `retrying`: the first answer was unusable and the grader is asked once more (026); shown as the grading step. */
export const GradingStepSchema = z.enum([...GRADING_STEPS, 'retrying']);
export type GradingStep = z.infer<typeof GradingStepSchema>;

export const MIN_NEXT_STEPS = 2;
export const MAX_NEXT_STEPS = 4;

const Text = z.string().trim().min(1);
const Score = z.number().int().min(1).max(5);
const NextSteps = z.array(Text).min(MIN_NEXT_STEPS).max(MAX_NEXT_STEPS);

export const HighlightSchema = z.object({ quote: Text, kind: z.enum(HIGHLIGHT_KINDS), note: z.string() });
export type Highlight = z.infer<typeof HighlightSchema>;
export const OutlinePointSchema = z.object({ label: Text, text: Text });
export type OutlinePoint = z.infer<typeof OutlinePointSchema>;

/**
 * What the report keeps of a grade (026, D-442). The grader's answer format has no upper caps: the
 * Claude CLI rejects an answer over a schema cap and the model may then end without any structured
 * answer. Grading keeps the first items up to these limits instead (`capGrade`).
 */
export const GRADE_LIMITS = { summary: 600, evidence: 4, strengths: 4, gaps: 4, highlights: 8, outline: 6, nextSteps: 4, storyPoints: 20 } as const;

const GradeQuestionSchema = z.object({
  number: z.number().int().min(1),
  score: Score,
  comment: Text,
  strengths: z.array(Text).max(GRADE_LIMITS.strengths),
  gaps: z.array(Text).max(GRADE_LIMITS.gaps),
  highlights: z.array(HighlightSchema).max(GRADE_LIMITS.highlights),
  outline: z.array(OutlinePointSchema).min(2).max(GRADE_LIMITS.outline),
});

/** The grader's answer for one question: minimums only (026). */
const GradeAnswerQuestionSchema = GradeQuestionSchema.extend({
  strengths: z.array(Text),
  gaps: z.array(Text),
  highlights: z.array(HighlightSchema),
  outline: z.array(OutlinePointSchema).min(2),
});

/** A story rehearsal's key point as the grader judges it (019). */
/** No length limit on `note`: a long note must not fail the whole grade; grading cuts it (STORY_NOTE_MAX). */
export const StoryPointGradeSchema = z.object({ number: z.number().int().min(1), landed: z.boolean(), note: z.string() });
export const STORY_NOTE_MAX = 300;

/** The grader's structured answer (AI output), before `capGrade` and the quote checks; minimums only (026). */
export const GradeSchema = z.object({
  signal: HiringSignalSchema,
  summary: Text,
  dimensions: z.array(z.object({ id: z.string(), score: Score, comment: Text, evidence: z.array(Text) })).min(1),
  questions: z.array(GradeAnswerQuestionSchema).min(1),
  nextSteps: z.array(Text).min(MIN_NEXT_STEPS),
  /** Only for story rehearsals (019): one entry per numbered key point. */
  storyPoints: z.array(StoryPointGradeSchema).optional(),
  /** Only for system design rounds (020): a comment per phase and comments on the diagram. No caps here:
   * a few extra items must not fail the whole grade; the report keeps known phases and six comments. */
  phases: z.array(z.object({ id: z.string(), comment: z.string() })).optional(),
  diagramComments: z.array(z.string()).optional(),
  /** Only for coding rounds (021): comments tied to lines of the final code and a verdict on the complexity discussion. */
  codeComments: z.array(z.object({ line: z.number().int(), comment: z.string() })).optional(),
  complexity: z.string().optional(),
});

export const DESIGN_COMMENT_MAX = 300;
/** A system design round's per-phase review and diagram comments (020); times in seconds. */
export const ReportDesignSchema = z.object({
  phases: z.array(
    z.object({
      id: z.string().min(1),
      name: Text,
      budget: z.number().int().min(0),
      used: z.number().int().min(0),
      reached: z.boolean(),
      comment: z.string().default(''),
    }),
  ),
  comments: z.array(z.string().max(DESIGN_COMMENT_MAX)).max(6).default([]),
});
export type ReportDesign = z.infer<typeof ReportDesignSchema>;

export const CODE_COMMENT_MAX = 300;
export const MAX_CODE_COMMENTS = 10;
/** A coding round's review (021): final tests, hints used, the complexity discussion, comments by line, phases. */
export const ReportCodingSchema = z.object({
  language: LanguageSchema,
  tests: z.object({
    status: z.string().min(1),
    passed: z.number().int().min(0),
    total: z.number().int().min(0),
    hidden: z.object({ passed: z.number().int().min(0), total: z.number().int().min(0) }).nullable(),
  }).nullable(),
  /** Hints used, with the time in seconds (FR-013). */
  hints: z.array(z.object({ rung: z.number().int().min(1), at: z.number().int().min(0), text: z.string() })).default([]),
  /** The independence score's cap from the hints (D-347). */
  cap: z.number().int().min(1).max(5).nullable().default(null),
  complexity: z.string().max(CODE_COMMENT_MAX * 2).default(''),
  comments: z.array(z.object({ line: z.number().int().min(1), comment: z.string().max(CODE_COMMENT_MAX) })).max(MAX_CODE_COMMENTS).default([]),
  phases: ReportDesignSchema.shape.phases.default([]),
});
export type ReportCoding = z.infer<typeof ReportCodingSchema>;

export const REHEARSAL_LABELS = ['Situation', 'Task', 'Action', 'Result', 'Metric'] as const;
/** The rehearsed story and its key points as judged (019); `landed: null` = not judged. */
export const ReportStorySchema = z.object({
  slug: z.string().min(1),
  title: Text,
  points: z.array(z.object({ label: z.enum(REHEARSAL_LABELS), text: z.string(), landed: z.boolean().nullable(), note: z.string().default('') })).default([]),
});
export type ReportStory = z.infer<typeof ReportStorySchema>;

/** The small-talk rubric's id (028): never a session's main rubric. */
export const SMALL_TALK_RUBRIC = 'small-talk';
export const SMALL_TALK_LIMITS = { summary: 600, tip: 300, comment: 300 } as const;

/** The grader's answer for the small talk (028, AI output): minimums only, like GradeSchema (D-442). */
export const SmallTalkGradeSchema = z.object({
  dimensions: z.array(z.object({ id: z.string(), score: Score, comment: z.string() })).min(1),
  summary: Text,
  tip: Text,
});
export type SmallTalkGrade = z.infer<typeof SmallTalkGradeSchema>;

/** The report's small-talk section (028): a rating, or why it could not be rated. */
export const ReportSmallTalkSchema = z.union([
  z.object({
    rubric: z.object({ id: z.string().min(1), name: Text }),
    rating: z.number().min(1).max(5),
    dimensions: z.array(z.object({ id: z.string().min(1), name: Text, score: Score, comment: z.string().max(SMALL_TALK_LIMITS.comment) })).min(1),
    summary: Text.max(SMALL_TALK_LIMITS.summary),
    tip: Text.max(SMALL_TALK_LIMITS.tip),
  }),
  z.object({ failure: Text }),
]);
export type ReportSmallTalk = z.infer<typeof ReportSmallTalkSchema>;
export type Grade = z.infer<typeof GradeSchema>;

const Named = z.object({ id: z.string().min(1), name: Text });

/** Fields shared by the report in the API (camelCase) and in the file (snake_case). */
const reportFields = {
  session: EntityIdSchema,
  graded: z.iso.datetime({ message: 'Use an ISO date and time, like 2026-12-21T10:00:00.000Z.' }),
  level: Named,
  rubric: Named,
  ai: AiUsedSchema,
  signal: HiringSignalSchema,
  summary: Text,
  dimensions: z.array(z.object({ id: z.string().min(1), name: Text, score: Score, comment: z.string(), evidence: z.array(Text).default([]) })).min(1),
  questions: z.array(
    GradeQuestionSchema.extend({
      id: z.string().min(1),
      title: Text,
      strengths: z.array(Text).default([]),
      gaps: z.array(Text).default([]),
      highlights: z.array(HighlightSchema.extend({ note: z.string().default('') })).default([]),
    }),
  ),
  /** The company values this session was graded with (018). */
  values: z.object({ company: Text, names: z.array(Text).min(1) }).optional(),
  /** The story this session rehearsed and its key points (019). */
  story: ReportStorySchema.optional(),
  /** A system design round's phase review and diagram comments (020). */
  design: ReportDesignSchema.optional(),
  /** A coding round's tests, hints, complexity and code comments (021). */
  coding: ReportCodingSchema.optional(),
  quotes: z.object({ repaired: z.number().int().min(0), dropped: z.number().int().min(0) }).default({ repaired: 0, dropped: 0 }),
};

/** `smallTalk` (API) / `small_talk` (file): the small-talk rating (028); absent without small talk. */
export const FeedbackReportSchema = z.object({ ...reportFields, nextSteps: NextSteps, smallTalk: ReportSmallTalkSchema.optional() });
export type FeedbackReport = z.infer<typeof FeedbackReportSchema>;
export type ReportQuestion = FeedbackReport['questions'][number];
export type ReportDimension = FeedbackReport['dimensions'][number];

/** `sessions/<id>/feedback.md` front matter (contracts/files.md). Unknown keys are ignored. */
export const FeedbackFrontMatterSchema = z.object({ ...reportFields, next_steps: NextSteps, small_talk: ReportSmallTalkSchema.optional() });
export type FeedbackFrontMatter = z.infer<typeof FeedbackFrontMatterSchema>;

export function toFrontMatter(report: FeedbackReport): FeedbackFrontMatter {
  const { nextSteps, smallTalk, ...rest } = report;
  return { ...rest, next_steps: nextSteps, ...(smallTalk ? { small_talk: smallTalk } : {}) };
}

export function fromFrontMatter(front: FeedbackFrontMatter): FeedbackReport {
  const { next_steps: nextSteps, small_talk: smallTalk, ...rest } = front;
  return { ...rest, nextSteps, ...(smallTalk ? { smallTalk } : {}) };
}

export const FEEDBACK_STATES = ['none', 'grading', 'ready', 'invalid'] as const;

/** GET /api/sessions/:id/feedback */
export const FeedbackViewSchema = z.object({
  session: SessionViewSchema,
  file: z.string(),
  state: z.enum(FEEDBACK_STATES),
  step: GradingStepSchema.nullable(),
  report: FeedbackReportSchema.nullable(),
  issue: z.object({ file: z.string(), field: z.string(), message: z.string() }).nullable(),
  failure: TurnFailureSchema.nullable(),
  blocked: z.string().nullable(),
  rubric: Named.nullable(),
  grader: AiUsedSchema,
  missingQuestions: z.array(z.string()),
});
export type FeedbackView = z.infer<typeof FeedbackViewSchema>;

/** One NDJSON line of POST /api/sessions/:id/feedback. */
export const GradeEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('step'), step: GradingStepSchema }),
  z.object({ type: z.literal('done'), feedback: FeedbackViewSchema }),
  z.object({ type: z.literal('failure'), failure: TurnFailureSchema, feedback: FeedbackViewSchema }),
]);
export type GradeEvent = z.infer<typeof GradeEventSchema>;

export const GradeRequestSchema = z.object({ replace: z.boolean().optional() });
export type GradeRequest = z.infer<typeof GradeRequestSchema>;
