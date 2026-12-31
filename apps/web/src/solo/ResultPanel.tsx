import { type Language, LANGUAGE_NAMES, REVIEW_VERDICT_LABELS, resultFacts, SOLO_RESULT_LABELS, type SoloAttemptView } from '@interview-prep/shared';
import { useState } from 'react';
import { LazyEditor } from '../coding/LazyEditor.tsx';

const providerName = (p: string) => (p === 'fake' ? 'the fake provider (test mode)' : p === 'claude' ? 'Claude' : 'Gemini');

interface ReviewProps {
  attempt: SoloAttemptView;
  busy: boolean;
  error: string;
  /** Absent: read-only (History). */
  onReview?: () => void;
}

/** Review my solution: says what it sends and where, then the grader's verdict, complexity and line comments (FR-031). */
export function ReviewCard({ attempt, busy, error, onReview }: ReviewProps) {
  const review = attempt.review;
  const ai = attempt.reviewAi;
  return (
    <section className="solo-card" aria-labelledby="review-title">
      <h3 id="review-title">Review</h3>
      {!review && <p className="hint">Sends the problem, your {LANGUAGE_NAMES[attempt.language]} code and the latest results to the grader ({providerName(ai.provider)}, {ai.model}, effort {ai.effort}). Nothing is sent until you ask.</p>}
      {review && (
        <>
          <p><b>{REVIEW_VERDICT_LABELS[review.verdict]}.</b> {review.summary}</p>
          <p className="hint">Complexity: {review.complexity.time} time · {review.complexity.space} space · {review.complexity.matches ? 'matches the reference' : 'differs from the reference'}{review.complexity.note && ` · ${review.complexity.note}`}</p>
          {review.comments.length > 0 && <ul className="plain-list">{review.comments.map((c) => <li key={`${c.line}-${c.text}`}>Line {c.line}: {c.text}</li>)}</ul>}
          <p className="hint">Grader · {providerName(review.ai.provider)} · {review.ai.model} · effort {review.ai.effort}</p>
        </>
      )}
      {error && <p role="alert" className="status status-error">{error}</p>}
      {onReview && (
        <div className="actions">
          <button type="button" className="button" disabled={busy} onClick={onReview}>{busy ? 'Reviewing…' : error ? 'Try again' : review ? 'Review again' : 'Review my solution'}</button>
        </div>
      )}
    </section>
  );
}

/** The Python reference, offered after the first Submit and recorded (FR-032, D-558 answer 3). */
export function ReferenceCard({ attempt, busy, onShow }: { attempt: SoloAttemptView; busy: boolean; onShow: () => void }) {
  if (!attempt.hasReference) return <p className="hint">This problem has no reference solution.</p>;
  if (attempt.reference === null) {
    return (
      <div className="actions">
        <button type="button" className="button" disabled={busy || attempt.submits === 0} onClick={onShow}>Show reference solution (Python)</button>
        <span className="hint">Seeing it is recorded: a later solve counts as solved with help.</span>
      </div>
    );
  }
  return (
    <section className="solo-card" aria-labelledby="reference-title">
      <h3 id="reference-title">Reference solution · Python</h3>
      <LazyEditor value={attempt.reference} language="python" label="Reference solution, Python" readOnly />
    </section>
  );
}

interface ResultPanelProps {
  attempt: SoloAttemptView;
  languages: readonly Language[];
  review: { busy: boolean; error: string; run: () => void };
  reference: { busy: boolean; show: () => void };
  onAllHints: () => void;
  onNext: () => void;
  onAgain: (language: Language) => void;
}

/** "Solve again in another language" (FR-033). */
function SolveAgain({ languages, current, onAgain }: { languages: readonly Language[]; current: Language; onAgain: (l: Language) => void }) {
  const others = languages.filter((l) => l !== current);
  const [choice, setChoice] = useState<Language | undefined>(others[0]);
  if (!choice) return null;
  return (
    <span className="solo-again">
      <select className="input ws-compact" aria-label="Language for the new attempt" value={choice} onChange={(e) => setChoice(e.target.value as Language)}>
        {others.map((l) => <option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}
      </select>
      <button type="button" className="button-ghost ws-compact" onClick={() => onAgain(choice)}>Solve again in another language</button>
    </span>
  );
}

/** The Result tab after a Submit (wireframe note 6, FR-030). */
export function ResultPanel({ attempt, languages, review, reference, onAllHints, onNext, onAgain }: ResultPanelProps) {
  const solved = attempt.solved !== null;
  return (
    <div className="solo-result">
      <div className="ws-dock-row">
        <h3 className={solved ? 'status-success' : undefined}>{solved ? SOLO_RESULT_LABELS[attempt.result] : 'Not yet'}</h3>
        <span className="hint">{resultFacts(attempt)}</span>
      </div>
      <div className="ws-dock-row">
        {attempt.complexity && <span><b>Reference complexity</b> {attempt.complexity.time} time · {attempt.complexity.space} space</span>}
        <span className="spacer" />
        <button type="button" className="button-ghost ws-compact" onClick={onAllHints}>All hints</button>
      </div>
      <div className="actions">
        <button type="button" className="button-primary ws-compact" onClick={onNext}>Next problem →</button>
        <SolveAgain languages={languages} current={attempt.language} onAgain={onAgain} />
      </div>
      <ReviewCard attempt={attempt} busy={review.busy} error={review.error} onReview={review.run} />
      <ReferenceCard attempt={attempt} busy={reference.busy} onShow={reference.show} />
      <p className="hint">Saved to History as Solo coding.</p>
    </div>
  );
}
