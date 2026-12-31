import { z } from 'zod';
import { type Language, LANGUAGE_NAMES, LanguageSchema } from './codingLanguages.ts';
import { CodingProblemViewSchema, HintUseSchema, MAX_CODE_LENGTH, RunModeSchema, RunRecordSchema, RunResultSchema } from './coding.ts';
import { formatClock } from './design.ts';
import { AiUsedSchema } from './practiceApi.ts';

/** Solo coding (036): attempts at a problem without an interviewer (specs/036-coding-practice-mode/data-model.md). */

export const SOLO_CODING_TYPE = 'solo-coding';
export const SOLO_TYPE_NAME = 'Solo coding';
export const isSoloType = (type: string) => type === SOLO_CODING_TYPE;

export const SOLO_TIMERS = ['off', 'stopwatch', 'countdown'] as const;
export const SoloTimerSchema = z.enum(SOLO_TIMERS);
export type SoloTimer = z.infer<typeof SoloTimerSchema>;
/** Countdown minutes by difficulty (D-553); a problem without one counts as medium. */
export const COUNTDOWN_MINUTES = { easy: 15, medium: 25, hard: 40 } as const;
export const countdownMinutes = (difficulty: string | undefined) => COUNTDOWN_MINUTES[(difficulty ?? 'medium') as keyof typeof COUNTDOWN_MINUTES] ?? COUNTDOWN_MINUTES.medium;

export const SOLO_STATUSES = ['new', 'attempted', 'solved'] as const;
export const SoloStatusSchema = z.enum(SOLO_STATUSES);
export type SoloStatus = z.infer<typeof SoloStatusSchema>;
export const SOLO_STATUS_LABELS: Readonly<Record<SoloStatus, string>> = { new: 'New', attempted: 'Attempted', solved: 'Solved' };

export const SOLO_RESULTS = ['solved', 'solved-with-help', 'not-solved'] as const;
export const SoloResultSchema = z.enum(SOLO_RESULTS);
export type SoloResult = z.infer<typeof SoloResultSchema>;
export const SOLO_RESULT_LABELS: Readonly<Record<SoloResult, string>> = { solved: 'Solved', 'solved-with-help': 'Solved with help', 'not-solved': 'Not solved' };

const Count = z.number().int().min(0);
const Text = z.string().trim().min(1);

// The review (R8): the grader's answer, and as saved with the attempt.

export const REVIEW_VERDICTS = ['correct', 'partly', 'incorrect'] as const;
export const REVIEW_VERDICT_LABELS: Readonly<Record<(typeof REVIEW_VERDICTS)[number], string>> = { correct: 'Correct', partly: 'Partly correct', incorrect: 'Not correct yet' };
export const REVIEW_MAX_COMMENTS = 8;
export const SoloReviewAnswerSchema = z.object({
  summary: Text.max(1200),
  verdict: z.enum(REVIEW_VERDICTS),
  complexity: z.object({ time: Text.max(80), space: Text.max(80), matches: z.boolean(), note: z.string().max(600).default('') }),
  comments: z.array(z.object({ line: z.number().int().min(1), text: Text.max(600) })).max(REVIEW_MAX_COMMENTS).default([]),
});
export type SoloReviewAnswer = z.infer<typeof SoloReviewAnswerSchema>;
export const SoloReviewSchema = SoloReviewAnswerSchema.extend({ at: z.iso.datetime(), ai: AiUsedSchema });
export type SoloReview = z.infer<typeof SoloReviewSchema>;

// The `solo:` block of the attempt's session.md (data-model.md).

export const SoloSolvedFileSchema = z.object({ at_ms: Count, language: LanguageSchema, first_submit: z.boolean(), passed: Count, total: Count, hidden_passed: Count, hidden_total: Count });
export type SoloSolvedFile = z.infer<typeof SoloSolvedFileSchema>;
export const SoloHintFileSchema = z.object({ rung: z.number().int().min(1), at_ms: Count, text: Text });

export const SoloFrontMatterSchema = z.object({
  language: LanguageSchema,
  timer: SoloTimerSchema.default('off'),
  time_ms: Count.default(0),
  runs: Count.default(0),
  submits: Count.default(0),
  last_run: RunRecordSchema.optional(),
  last_submit: RunRecordSchema.optional(),
  solved: SoloSolvedFileSchema.optional(),
  hints: z.array(SoloHintFileSchema).default([]),
  approach_at_ms: Count.optional(),
  reference_at_ms: Count.optional(),
  review: SoloReviewSchema.optional(),
});
export type SoloFrontMatter = z.infer<typeof SoloFrontMatterSchema>;

/** Solved, solved after seeing the reference, or not solved (yet). */
export function soloResult(fm: Pick<SoloFrontMatter, 'solved' | 'reference_at_ms'>): SoloResult {
  if (!fm.solved) return 'not-solved';
  return fm.reference_at_ms !== undefined && fm.reference_at_ms <= fm.solved.at_ms ? 'solved-with-help' : 'solved';
}

// API views (contracts/api.md).

export const SoloSolvedSchema = z.object({ atMs: Count, language: LanguageSchema, firstSubmit: z.boolean(), passed: Count, total: Count, hiddenPassed: Count, hiddenTotal: Count });
export type SoloSolved = z.infer<typeof SoloSolvedSchema>;

export const SoloAttemptViewSchema = z.object({
  id: z.string(),
  question: z.string(),
  title: z.string(),
  startedAt: z.string(),
  status: z.enum(['active', 'completed']),
  result: SoloResultSchema,
  language: LanguageSchema,
  timer: SoloTimerSchema,
  timeMs: Count,
  code: z.partialRecord(LanguageSchema, z.string()),
  runs: Count,
  submits: Count,
  lastRun: RunResultSchema.nullable(),
  lastSubmit: RunResultSchema.nullable(),
  solved: SoloSolvedSchema.nullable(),
  hints: z.array(HintUseSchema),
  hintCount: Count,
  approachAtMs: Count.nullable(),
  /** Show approach or a Submit opened the whole ladder and the reference complexity (D-550). */
  unlocked: z.boolean(),
  allHints: z.array(z.string()),
  complexity: z.object({ time: z.string(), space: z.string() }).nullable(),
  referenceAtMs: Count.nullable(),
  /** The Python reference, once shown (D-558 answer 3). */
  reference: z.string().nullable(),
  hasReference: z.boolean(),
  review: SoloReviewSchema.nullable(),
  /** The grader job Review my solution would use: what it says it sends to (FR-031). */
  reviewAi: AiUsedSchema,
  running: z.boolean(),
});
export type SoloAttemptView = z.infer<typeof SoloAttemptViewSchema>;

export const SoloAttemptSummarySchema = z.object({
  id: z.string(),
  startedAt: z.string(),
  language: LanguageSchema,
  result: SoloResultSchema,
  timeMs: Count,
  solveMs: Count.nullable(),
  hints: Count,
  hidden: z.object({ passed: Count, total: Count }).nullable(),
});
export type SoloAttemptSummary = z.infer<typeof SoloAttemptSummarySchema>;

const Named = z.object({ id: z.string(), name: z.string() });

export const SoloProblemRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  pattern: Named,
  difficulty: z.string().nullable(),
  levels: z.array(z.string()),
  status: SoloStatusSchema,
  last: z.object({ startedAt: z.string(), language: LanguageSchema }).nullable(),
  best: z.object({ ms: Count, hints: Count }).nullable(),
});
export type SoloProblemRow = z.infer<typeof SoloProblemRowSchema>;

export const SoloProblemsViewSchema = z.object({
  library: z.boolean(),
  problems: z.array(SoloProblemRowSchema),
  /** Coding subcategories with runnable problems, in taxonomy order. */
  patterns: z.array(Named),
  /** The plan's target level, for "Only my level" (null without a plan). */
  level: Named.nullable(),
});
export type SoloProblemsView = z.infer<typeof SoloProblemsViewSchema>;

export const SoloProblemViewSchema = z.object({
  problem: CodingProblemViewSchema,
  pattern: Named,
  whyAsked: z.string().nullable(),
  status: SoloStatusSchema,
  attempts: z.array(SoloAttemptSummarySchema),
  /** The open attempt the problem resumes, if any (D-559). */
  attempt: SoloAttemptViewSchema.nullable(),
  library: z.boolean(),
});
export type SoloProblemView = z.infer<typeof SoloProblemViewSchema>;

// Requests.

const Code = z.string().max(MAX_CODE_LENGTH, `Code is limited to ${MAX_CODE_LENGTH.toLocaleString('en')} characters.`);
const Elapsed = Count.max(30 * 24 * 3600 * 1000);
export const SoloCreateRequestSchema = z.object({ question: z.string().min(1), language: LanguageSchema, code: Code, timer: SoloTimerSchema.default('off'), elapsedMs: Elapsed.default(0) });
export type SoloCreateRequest = z.infer<typeof SoloCreateRequestSchema>;
export const SoloSaveRequestSchema = z.object({ language: LanguageSchema, code: Code, elapsedMs: Elapsed.default(0) });
export type SoloSaveRequest = z.infer<typeof SoloSaveRequestSchema>;
export const SoloRunRequestSchema = SoloSaveRequestSchema.extend({ mode: RunModeSchema });
export type SoloRunRequest = z.infer<typeof SoloRunRequestSchema>;
export const SoloElapsedRequestSchema = z.object({ elapsedMs: Elapsed.default(0) });
export const SoloTimerRequestSchema = z.object({ timer: SoloTimerSchema });
export const SoloRunResponseSchema = z.object({ result: RunResultSchema, attempt: SoloAttemptViewSchema });

// Pure rules (FR-022 to FR-024, research R7).

/** What the problem list needs to know about one attempt. */
export interface AttemptFact {
  id: string;
  started: string;
  language: Language;
  solved: boolean;
  solveMs: number | null;
  hints: number;
}

export function problemStatus(attempts: readonly AttemptFact[]): SoloStatus {
  if (attempts.some((a) => a.solved)) return 'solved';
  return attempts.length > 0 ? 'attempted' : 'new';
}

export function lastAttempt(attempts: readonly AttemptFact[]): SoloProblemRow['last'] {
  const newest = [...attempts].sort((a, b) => b.started.localeCompare(a.started))[0];
  return newest ? { startedAt: newest.started, language: newest.language } : null;
}

/** The fastest solve, with its hints; fewer hints wins a tie. */
export function bestSolve(attempts: readonly AttemptFact[]): SoloProblemRow['best'] {
  const solved = attempts.filter((a) => a.solved && a.solveMs !== null).sort((a, b) => a.solveMs! - b.solveMs! || a.hints - b.hints);
  return solved[0] ? { ms: solved[0].solveMs!, hints: solved[0].hints } : null;
}

export interface SoloFilters {
  /** Pattern ids; empty means every pattern. */
  patterns: string[];
  /** Difficulties; empty means every difficulty. */
  difficulties: string[];
  statuses: SoloStatus[];
  onlyMyLevel: boolean;
  q: string;
}

export const DEFAULT_SOLO_FILTERS: SoloFilters = { patterns: [], difficulties: [], statuses: [...SOLO_STATUSES], onlyMyLevel: true, q: '' };

const fold = (text: string) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

/** The rows the filters keep; the level applies only when a level is known. */
export function filterProblems(rows: readonly SoloProblemRow[], filters: SoloFilters, level: string | null): SoloProblemRow[] {
  const q = fold(filters.q.trim());
  return rows.filter((r) =>
    (filters.patterns.length === 0 || filters.patterns.includes(r.pattern.id))
    && (filters.difficulties.length === 0 || (r.difficulty !== null && filters.difficulties.includes(r.difficulty)))
    && filters.statuses.includes(r.status)
    && (!filters.onlyMyLevel || level === null || r.levels.length === 0 || r.levels.includes(level))
    && (q === '' || fold(r.title).includes(q)));
}

const DIFFICULTY_ORDER: Readonly<Record<string, number>> = { easy: 0, medium: 1, hard: 2 };
const difficultyRank = (d: string | null) => (d === null ? 3 : DIFFICULTY_ORDER[d] ?? 3);

/** Solved share per pattern among the rows (the weakest pattern is the lowest share). */
function solvedShare(rows: readonly SoloProblemRow[]): Map<string, number> {
  const counts = new Map<string, { solved: number; total: number }>();
  for (const r of rows) {
    const c = counts.get(r.pattern.id) ?? { solved: 0, total: 0 };
    counts.set(r.pattern.id, { solved: c.solved + (r.status === 'solved' ? 1 : 0), total: c.total + 1 });
  }
  return new Map([...counts].map(([id, c]) => [id, c.solved / c.total]));
}

/**
 * The next problem (FR-024, R7): unsolved rows of the weakest pattern (lowest solved share, ties
 * in pattern order), easier first, attempted before new, then by title; `skip` leaves one out.
 */
export function nextProblem(rows: readonly SoloProblemRow[], patternOrder: readonly string[], skip?: string): SoloProblemRow | null {
  const share = solvedShare(rows);
  const order = (id: string) => (patternOrder.includes(id) ? patternOrder.indexOf(id) : patternOrder.length);
  const open = rows.filter((r) => r.status !== 'solved' && r.id !== skip);
  const sorted = [...open].sort((a, b) =>
    share.get(a.pattern.id)! - share.get(b.pattern.id)!
    || order(a.pattern.id) - order(b.pattern.id)
    || difficultyRank(a.difficulty) - difficultyRank(b.difficulty)
    || (a.status === 'attempted' ? 0 : 1) - (b.status === 'attempted' ? 0 : 1)
    || a.title.localeCompare(b.title));
  return sorted[0] ?? null;
}

/** Solved out of total per pattern, in pattern order (Progress by pattern). */
export function patternProgress(rows: readonly SoloProblemRow[], patterns: readonly { id: string; name: string }[]) {
  return patterns
    .map((p) => ({ ...p, total: rows.filter((r) => r.pattern.id === p.id).length, solved: rows.filter((r) => r.pattern.id === p.id && r.status === 'solved').length }))
    .filter((p) => p.total > 0);
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The Result tab's facts line (wireframe coding-practice note 6). */
export function resultFacts(attempt: Pick<SoloAttemptView, 'lastSubmit' | 'solved' | 'language' | 'timeMs' | 'hints'>): string {
  const run = attempt.lastSubmit;
  const parts: string[] = [];
  if (run) parts.push(`examples ${run.passed} of ${run.total}`, ...(run.hidden ? [`hidden tests ${run.hidden.passed} of ${run.hidden.total}`] : []));
  parts.push(LANGUAGE_NAMES[attempt.solved?.language ?? attempt.language], formatClock(attempt.solved?.atMs ?? attempt.timeMs), plural(attempt.hints.length, 'hint'));
  if (attempt.solved) parts.push(attempt.solved.firstSubmit ? 'first Submit' : 'not the first Submit');
  return parts.join(' · ');
}
