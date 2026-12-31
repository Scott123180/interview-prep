import { answerRecordings, type Attempt, type AttemptReview } from '@interview-prep/shared';
import { labelsOf, type RecordContext, reportSummary, soloSummaryOf, statusOf } from './entries.ts';
import type { ValidSession } from './sessionIndex.ts';

function reviewOf(session: ValidSession, number: number): AttemptReview | null {
  const question = session.report?.ok ? session.report.report.questions.find((q) => q.number === number) : undefined;
  if (!question) return null;
  const { score, comment, strengths, gaps, highlights } = question;
  return { score, comment, strengths, gaps, highlights };
}

/** The attempts of one session: each position holding the question id (FR-020). */
function sessionAttempts(questionId: string, session: ValidSession, ctx: RecordContext): Attempt[] {
  const { frontMatter: fm, entries, titles } = session.read.record;
  const recorded = answerRecordings(entries, fm.delivery);
  const shared = { sessionId: session.id, startedAt: fm.started, status: statusOf(fm, ctx.running), ...labelsOf(fm, ctx.snapshot), report: reportSummary(session.report), solo: soloSummaryOf(session, ctx.snapshot) };
  return fm.questions.flatMap((id, i) => {
    if (id !== questionId) return [];
    const number = i + 1;
    const indexes = entries.flatMap((e, at) => (e.question === number ? [at] : []));
    const recordings = indexes.flatMap((at, entry) => (recorded.has(at) ? [{ entry, file: recorded.get(at)! }] : []));
    return [{ ...shared, number, title: titles[i] ?? id, entries: indexes.map((at) => entries[at]!), review: reviewOf(session, number), recordings }];
  });
}

/** Every attempt at a question, newest first, then by number (data-model.md Attempt). */
export function attemptsOf(questionId: string, sessions: readonly ValidSession[], ctx: RecordContext): Attempt[] {
  return sessions
    .flatMap((s) => sessionAttempts(questionId, s, ctx))
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt) || a.sessionId.localeCompare(b.sessionId) || a.number - b.number);
}
