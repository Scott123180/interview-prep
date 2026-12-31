import { answerRecordings, formatClock, hintsFor, type ReportQuestion, type SessionView } from '@interview-prep/shared';
import { Fragment } from 'react';
import { Link } from 'react-router';
import { AnswerAudio } from '../speech/index.ts';
import { highlightSegments } from './highlight.ts';
import { retryLink } from './retry.ts';

const KIND_LABEL = { strong: 'strong', vague: 'vague', filler: 'filler' } as const;

function Answer({ text, question }: { text: string; question: ReportQuestion }) {
  return (
    <p className="review-answer">
      {highlightSegments(text, question.highlights).map((s, i) =>
        'kind' in s ? (
          <span key={i} className="hl">
            <mark className={`hl-${s.kind}`}>{s.text}</mark>
            <span className="hl-label">{KIND_LABEL[s.kind]}</span>
          </span>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </p>
  );
}

function Points({ title, items }: { title: string; items: readonly string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="review-label">{title}</h4>
      <ul aria-label={title} className="plain-list">{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  );
}

function Notes({ question }: { question: ReportQuestion }) {
  const notes = question.highlights.filter((h) => h.note);
  if (notes.length === 0) return null;
  return (
    <ul className="plain-list review-notes" aria-label="Notes on highlighted passages">
      {notes.map((h) => <li key={h.quote}><span className={`hl-label hl-label-${h.kind}`}>{h.kind}</span> “{h.quote}”: {h.note}</li>)}
    </ul>
  );
}

function Outline({ question }: { question: ReportQuestion }) {
  return (
    <div className="card card-muted outline">
      <h4 className="review-label">Stronger outline</h4>
      <p className="hint">Built from your own answer. Square brackets mark what to add.</p>
      <ol aria-label="Stronger outline">{question.outline.map((p) => <li key={p.label + p.text}><strong>{p.label}:</strong> {p.text}</li>)}</ol>
    </div>
  );
}

/** Notes after each answer and coach hints given during this question (029, FR-021). */
function LiveHelp({ session, number }: { session: SessionView; number: number }) {
  const notes = (session.answerNotes ?? []).filter((n) => n.question === number);
  const hints = hintsFor(session.coachHints ?? [], number);
  if (notes.length === 0 && hints.length === 0) return null;
  return (
    <div className="review-grid">
      {notes.length > 0 && (
        <div>
          <h4 className="review-label">Notes during the interview</h4>
          <ul aria-label="Notes during the interview" className="plain-list">{notes.map((n) => <li key={n.answer}>{n.score}/5 · {n.text}</li>)}</ul>
        </div>
      )}
      {hints.length > 0 && (
        <div>
          <h4 className="review-label">Coach hints used</h4>
          <ul aria-label="Coach hints used" className="plain-list">
            {hints.map((h) => <li key={`${h.atMs}${h.text}`}><span className="hint">{formatClock(h.atMs)}{h.story && ` · Suggested story: ${h.story.title}`}</span> {h.text}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

interface ReviewProps {
  question: ReportQuestion;
  session: SessionView;
  /** The question still exists in the library. */
  exists: boolean;
  /** Retry is the screen's primary action (the weakest answer). */
  primary: boolean;
}

/** One answered question: highlights, coach comment, stronger outline, retry (FR-017, FR-018). */
export function QuestionReview({ question, session, exists, primary }: ReviewProps) {
  const recordings = answerRecordings(session.transcript, session.delivery ?? []);
  const answers = session.transcript.flatMap((e, at) => (e.kind === 'answer' && e.question === question.number ? [{ text: e.text, file: recordings.get(at) }] : []));
  const retry = retryLink(session.setup, question.id, exists);
  const label = `Q${question.number} · ${question.title}`;
  return (
    <details className="card review" open={question.score < 4} aria-label={`${label}, ${question.score} out of 5`} role="group">
      <summary className="review-summary"><span>{label}</span><b className={question.score >= 4 ? 'score-ok' : 'score-low'}>{question.score}/5</b></summary>
      <h4 className="review-label">Your answer</h4>
      {answers.map((a, i) => (
        <Fragment key={i}>
          <Answer text={a.text} question={question} />
          {a.file && <AnswerAudio sessionId={session.id} file={a.file} />}
        </Fragment>
      ))}
      <Notes question={question} />
      <div className="review-grid">
        <Points title="Strengths" items={question.strengths} />
        <Points title="Gaps" items={question.gaps} />
      </div>
      <p className="review-comment"><strong>Coach:</strong> {question.comment}</p>
      <LiveHelp session={session} number={question.number} />
      <Outline question={question} />
      <div className="actions">
        <Link className={primary ? 'button-primary' : 'button'} to={retry.to} state={retry.state}>Retry this question</Link>
        {exists && <Link className="button-ghost" to={`/question-bank/questions/${encodeURIComponent(question.id)}`}>Open question</Link>}
        <Link className="button-ghost" to={`/story-bank/new?${new URLSearchParams({ session: session.id, question: String(question.number) }).toString()}`}>Save as story</Link>
      </div>
    </details>
  );
}
