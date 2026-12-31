import {
  type AttemptFact,
  bestSolve,
  type CodingProblem,
  fromRunRecord,
  type Language,
  lastAttempt,
  problemStatus,
  problemView,
  type Question,
  type SoloAttemptSummary,
  type SoloAttemptView,
  type SoloProblemRow,
  soloResult,
  summarizeProblem,
} from '@interview-prep/shared';
import type { AiUsed } from '../ai/index.ts';
import type { SoloFact } from '../history/index.ts';
import type { AttemptFile } from './file.ts';

/** A runnable problem: the question as the content index has it, and its full coding block. */
export interface Problem {
  question: Question;
  coding: CodingProblem;
}

/** One solo attempt as the history facts know it. */
export type SoloAttemptFact = { id: string; started: string; solo: SoloFact };

export const attemptFact = (f: SoloAttemptFact): AttemptFact => ({ id: f.id, started: f.started, language: f.solo.language, solved: f.solo.solved, solveMs: f.solo.solveMs, hints: f.solo.hints });

/** One row of Solve problems (FR-021, FR-023). */
export function problemRow(question: Question, pattern: { id: string; name: string }, attempts: readonly SoloAttemptFact[]): SoloProblemRow {
  const facts = attempts.map(attemptFact);
  return {
    id: question.id,
    title: question.title,
    pattern,
    difficulty: question.difficulty ?? null,
    levels: question.levels,
    status: problemStatus(facts),
    last: lastAttempt(facts),
    best: bestSolve(facts),
  };
}

/** An earlier attempt in the Attempts tab (FR-027). */
export function attemptSummary(f: SoloAttemptFact): SoloAttemptSummary {
  const s = f.solo;
  return { id: f.id, startedAt: f.started, language: s.language, result: s.solved ? (s.withHelp ? 'solved-with-help' : 'solved') : 'not-solved', timeMs: s.timeMs, solveMs: s.solveMs, hints: s.hints, hidden: s.hidden };
}

export interface ViewExtras {
  code: Partial<Record<Language, string>>;
  reference: string | null;
  hasReference: boolean;
  reviewAi: AiUsed;
  running: boolean;
}

/** Whole ladder and reference complexity are open once the approach was shown or a Submit was made (D-550). */
const isUnlocked = (a: AttemptFile) => a.solo.approach_at_ms !== undefined || a.solo.submits > 0;

function solvedView(a: AttemptFile): SoloAttemptView['solved'] {
  const s = a.solo.solved;
  return s ? { atMs: s.at_ms, language: s.language, firstSubmit: s.first_submit, passed: s.passed, total: s.total, hiddenPassed: s.hidden_passed, hiddenTotal: s.hidden_total } : null;
}

/** The attempt as the solving screen and History show it (contracts/api.md SoloAttemptView). */
export function attemptView(a: AttemptFile, problem: Problem | undefined, extras: ViewExtras): SoloAttemptView {
  const unlocked = isUnlocked(a);
  const complexity = problem?.coding.complexity;
  return {
    id: a.id,
    question: a.question,
    title: problem?.question.title ?? a.question,
    startedAt: a.started,
    status: a.status,
    result: soloResult(a.solo),
    language: a.solo.language,
    timer: a.solo.timer,
    timeMs: a.solo.time_ms,
    code: extras.code,
    runs: a.solo.runs,
    submits: a.solo.submits,
    lastRun: a.solo.last_run ? fromRunRecord(a.solo.last_run) : null,
    lastSubmit: a.solo.last_submit ? fromRunRecord(a.solo.last_submit) : null,
    solved: solvedView(a),
    hints: a.solo.hints.map((h) => ({ rung: h.rung, atMs: h.at_ms, text: h.text, source: 'prepared' as const })),
    hintCount: problem?.coding.hints.length ?? a.solo.hints.length,
    approachAtMs: a.solo.approach_at_ms ?? null,
    unlocked,
    allHints: unlocked ? [...(problem?.coding.hints ?? [])] : [],
    complexity: unlocked && complexity ? { time: complexity.time, space: complexity.space } : null,
    referenceAtMs: a.solo.reference_at_ms ?? null,
    reference: extras.reference,
    hasReference: extras.hasReference,
    review: a.solo.review ?? null,
    reviewAi: { provider: extras.reviewAi.provider as SoloAttemptView['reviewAi']['provider'], model: extras.reviewAi.model, effort: extras.reviewAi.effort },
    running: extras.running,
  };
}

/** The problem as the solving screen shows it: statement, signatures, examples, constraints. */
export const problemOfView = (p: Problem) => problemView(p.question, summarizeProblem(p.coding));

/**
 * The level "Only my level" filters by (D-573): the plan's target level, but only when at least one
 * problem is tagged with it, so an EM-only plan does not hide every coding problem.
 */
export function offeredLevel(
  levels: readonly { id: string; name: string }[],
  problems: readonly { levels: readonly string[] }[],
  levelId: string | undefined,
): { id: string; name: string } | null {
  const level = levels.find((l) => l.id === levelId);
  if (!level || !problems.some((p) => p.levels.includes(level.id))) return null;
  return { id: level.id, name: level.name };
}
