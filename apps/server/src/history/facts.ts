import type { SessionStatus } from '@interview-prep/shared';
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
  /** At least one answer was given. */
  answered: boolean;
  /** Mean of the report's dimension scores (1-5), null without a readable report. */
  score: number | null;
}

function scoreOf(session: ValidSession): number | null {
  const report = session.report;
  if (!report?.ok || report.report.dimensions.length === 0) return null;
  const scores = report.report.dimensions.map((d) => d.score);
  return scores.reduce((sum, s) => sum + s, 0) / scores.length;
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
      answered: entries.some((e) => e.speaker === 'you'),
      score: scoreOf(session),
    };
  });
}
