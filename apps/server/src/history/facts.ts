import type { DeliveryMetrics, HiringSignal, Language, LoopLink, SessionStatus, SoloFrontMatter } from '@interview-prep/shared';
import { isInterviewAnswer, soloResult } from '@interview-prep/shared';
import { statusOf } from './entries.ts';
import { localDay } from './filter.ts';
import type { ValidSession } from './sessionIndex.ts';

/** What the prep plan needs to know about one session (specs/012-prep-plan/research.md R7). */
export interface SessionFact {
  id: string;
  /** Local `YYYY-MM-DD` of the start. */
  day: string;
  started: string;
  status: SessionStatus;
  type: string;
  questions: string[];
  role: string | null;
  round: string | null;
  /** The story a rehearsal session told (019). */
  story: string | null;
  /** At least one answer was given. */
  answered: boolean;
  /** Mean of the report's dimension scores (1-5), null without a readable report. */
  score: number | null;
  /** The report's dimension scores (013 weak dimensions); [] without a readable report. */
  dimensions: { id: string; name: string; score: number }[];
  /** The delivery metrics of each voice answer (016), for Trends (022); [] for typed sessions. */
  delivery: DeliveryMetrics[];
  /** Seconds to start each timed answer (026), for Trends; [] without timing. */
  starts: number[];
  /** The report's hiring signal, null without a readable report (023 loop view). */
  signal: HiringSignal | null;
  /** The loop this session is a round of (023), or null. */
  loop: LoopLink | null;
  /** A solo coding attempt (036), or null for interviews. */
  solo: SoloFact | null;
}

/** What the plan, Trends and the problem list need to know about one solo attempt (036). */
export interface SoloFact {
  question: string;
  language: Language;
  solved: boolean;
  /** Solved after seeing the reference solution. */
  withHelp: boolean;
  /** Time on the attempt at the first passing Submit. */
  solveMs: number | null;
  timeMs: number;
  hints: number;
  /** Solved by the attempt's first Submit. */
  firstSubmit: boolean;
  /** At least one Submit. */
  submitted: boolean;
  /** Hidden tests passed by the latest Submit, null without one. */
  hidden: { passed: number; total: number } | null;
}

function soloFactOf(question: string, solo: SoloFrontMatter): SoloFact {
  return {
    question,
    language: solo.solved?.language ?? solo.language,
    solved: solo.solved !== undefined,
    withHelp: soloResult(solo) === 'solved-with-help',
    solveMs: solo.solved?.at_ms ?? null,
    timeMs: solo.time_ms,
    hints: solo.hints.length,
    firstSubmit: solo.solved?.first_submit === true,
    submitted: solo.submits > 0,
    hidden: solo.last_submit?.hidden_total === undefined ? null : { passed: solo.last_submit.hidden_passed ?? 0, total: solo.last_submit.hidden_total },
  };
}

function scoreOf(session: ValidSession): number | null {
  const report = session.report;
  if (!report?.ok || report.report.dimensions.length === 0) return null;
  const scores = report.report.dimensions.map((d) => d.score);
  return scores.reduce((sum, s) => sum + s, 0) / scores.length;
}

function dimensionsOf(session: ValidSession): SessionFact['dimensions'] {
  const report = session.report;
  return report?.ok ? report.report.dimensions.map((d) => ({ id: d.id, name: d.name, score: d.score })) : [];
}

/** One fact per valid session, in the index's order. */
export function factsOf(sessions: readonly ValidSession[], running: (id: string) => boolean): SessionFact[] {
  return sessions.map((session) => {
    const { frontMatter: fm, entries } = session.read.record;
    return {
      id: session.id,
      day: localDay(fm.started),
      started: fm.started,
      status: statusOf(fm, running),
      type: fm.type,
      questions: fm.questions,
      role: fm.role ?? null,
      round: fm.round ?? null,
      story: fm.story ?? null,
      // A solo attempt counts as answered once solved (036): plan items count solved problems.
      answered: fm.solo ? fm.solo.solved !== undefined : entries.some(isInterviewAnswer),
      score: scoreOf(session),
      dimensions: dimensionsOf(session),
      delivery: fm.delivery.map(({ seconds, words, wpm, fillers, pauses }) => ({ seconds, words, wpm, fillers, pauses })),
      starts: fm.time_to_start.map((s) => s.seconds),
      signal: session.report?.ok ? session.report.report.signal : null,
      loop: fm.loop ?? null,
      solo: fm.solo ? soloFactOf(fm.questions[0] ?? '', fm.solo) : null,
    };
  });
}
