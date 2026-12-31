import { answerRecordings, type FeedbackReport, type SessionView, type TranscriptEntry } from '@interview-prep/shared';
import { Fragment } from 'react';
import { Link } from 'react-router';
import { AnswerAudio } from '../speech/index.ts';

const WHO: Record<TranscriptEntry['kind'], string> = { question: 'Interviewer:', 'follow-up': 'Interviewer (follow-up):', closing: 'Interviewer:', answer: 'You:', 'small-talk': 'Interviewer:' };

/** A section's id and title: the small talk (028), a question, or the closing. */
function sectionOf(n: number | null, title: string | undefined): { id: string; title: string } {
  if (n === null) return { id: 'closing', title: 'Closing' };
  if (n === 0) return { id: 'small-talk', title: 'Small talk' };
  return { id: `q-${n}`, title: `Q${n} · ${title ?? `Question ${n}`}` };
}

/** Transcript entries; `recordings` (entry index → file) adds the kept audio under an answer (017). */
export function Entries({ entries, sessionId, recordings }: { entries: readonly TranscriptEntry[]; sessionId?: string; recordings?: ReadonlyMap<number, string> }) {
  return entries.map((e, i) => {
    const file = recordings?.get(i);
    return (
      <Fragment key={i}>
        <p className={e.speaker === 'you' ? 'transcript-entry transcript-you' : 'transcript-entry'}>
          <strong>{WHO[e.kind]}</strong> {e.text}
        </p>
        {file && sessionId && <AnswerAudio sessionId={sessionId} file={file} />}
      </Fragment>
    );
  });
}

/** The kept recordings of the entries of question `n`, by index in that question's entries. */
function sectionRecordings(session: SessionView, n: number | null): Map<number, string> {
  const all = answerRecordings(session.transcript, session.delivery ?? []);
  const indexes = session.transcript.flatMap((e, at) => (e.question === n ? [at] : []));
  return new Map(indexes.flatMap((at, i) => (all.has(at) ? [[i, all.get(at)!] as const] : [])));
}

interface SectionsProps {
  session: SessionView;
  report: FeedbackReport | null;
  /** Report question ids no longer in the content (no attempts link). */
  missing: readonly string[];
}

/** One section per asked question, then the closing (FR-014, FR-017). */
export function TranscriptSections({ session, report, missing }: SectionsProps) {
  const numbers = [...new Set(session.transcript.map((e) => e.question))];
  if (numbers.length === 0) return <p className="hint">Nothing was said in this session.</p>;
  return numbers.map((n) => {
    const entries = session.transcript.filter((e) => e.question === n);
    const question = n === null || n === 0 ? undefined : session.questions[n - 1];
    const { id, title } = sectionOf(n, question?.title);
    const score = report?.questions.find((q) => q.number === n)?.score;
    return (
      <section key={id} className="card transcript-section" aria-labelledby={`transcript-${id}`}>
        <div className="transcript-head">
          <h3 id={`transcript-${id}`}>{title}</h3>
          {score !== undefined && <span className="tag">{`${score}/5`}</span>}
          {question && !missing.includes(question.id) && <Link to={`/question-bank/questions/${encodeURIComponent(question.id)}#attempts`}>All attempts</Link>}
        </div>
        <Entries entries={entries} sessionId={session.id} recordings={sectionRecordings(session, n)} />
      </section>
    );
  });
}
