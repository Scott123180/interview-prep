import type { FeedbackReport, SessionView, TranscriptEntry } from '@interview-prep/shared';
import { Link } from 'react-router';

const WHO: Record<string, string> = { question: 'Interviewer:', 'follow-up': 'Interviewer (follow-up):', closing: 'Interviewer:', answer: 'You:' };

export function Entries({ entries }: { entries: readonly TranscriptEntry[] }) {
  return entries.map((e, i) => (
    <p key={i} className={e.speaker === 'you' ? 'transcript-entry transcript-you' : 'transcript-entry'}>
      <strong>{WHO[e.kind]}</strong> {e.text}
    </p>
  ));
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
    const question = n === null ? undefined : session.questions[n - 1];
    const id = n === null ? 'closing' : `q-${n}`;
    const score = report?.questions.find((q) => q.number === n)?.score;
    return (
      <section key={id} className="card transcript-section" aria-labelledby={`transcript-${id}`}>
        <div className="transcript-head">
          <h3 id={`transcript-${id}`}>{n === null ? 'Closing' : `Q${n} · ${question?.title ?? `Question ${n}`}`}</h3>
          {score !== undefined && <span className="tag">{`${score}/5`}</span>}
          {question && !missing.includes(question.id) && <Link to={`/question-bank/questions/${encodeURIComponent(question.id)}#attempts`}>All attempts</Link>}
        </div>
        <Entries entries={entries} />
      </section>
    );
  });
}
