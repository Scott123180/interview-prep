import type { AiUsedInfo, FeedbackView, GradingStep } from '@interview-prep/shared';
import { GRADING_STEPS } from '@interview-prep/shared';
import { useState } from 'react';
import { Link } from 'react-router';

const STEP_LABEL = (step: GradingStep, grader: AiUsedInfo) =>
  ({ preparing: 'Preparing the transcript', grading: `Grading with ${grader.model}`, checking: 'Checking quotes against your answers', saving: 'Saving the report' })[step];

/** Progress while grading, announced to screen readers (FR-014). */
export function GradingPanel({ step, grader }: { step: GradingStep; grader: AiUsedInfo }) {
  return (
    <section className="card" aria-labelledby="grading-title">
      <h2 id="grading-title">Grading your answers…</h2>
      <p role="status">Step {GRADING_STEPS.indexOf(step) + 1} of {GRADING_STEPS.length}: {STEP_LABEL(step, grader)}</p>
      <progress aria-label="Grading progress" />
      <p className="hint">This can take a few minutes. You can leave this page; the report is saved when it is done.</p>
    </section>
  );
}

/** What grading sends to the provider (020 design, 021 coding). */
function sentNote(view: FeedbackView, provider: string): string {
  if (view.session.design) return `Your answers, final diagram and notes are sent to ${provider}.`;
  if (view.session.coding) return `Your answers, final code, test results and hints used are sent to ${provider}.`;
  return `Your answers are sent to ${provider}; your scratchpad is not.`;
}

/** No report yet: what grading sends where, and the button (FR-013). */
export function GradePrompt({ view, onGrade }: { view: FeedbackView; onGrade: () => void }) {
  const { grader } = view;
  return (
    <section className="card" aria-labelledby="grade-title">
      <h2 id="grade-title">Feedback report</h2>
      <p>Grades with {grader.model} ({grader.provider}, {grader.effort} effort) against the {view.rubric?.name ?? 'session'} rubric.</p>
      <p className="hint">{sentNote(view, grader.provider)}</p>
      <div className="actions"><button type="button" className="button-primary" onClick={onGrade}>Grade this session</button></div>
    </section>
  );
}

export function FailurePanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="notice-warning">
      <p>{message}</p>
      <button type="button" className="button-primary" onClick={onRetry}>Try again</button>
    </div>
  );
}

export function Blocked({ reason }: { reason: string }) {
  return (
    <div className="notice-warning">
      <p>{reason}</p>
      <p><Link to="/practice">Back to Practice</Link></p>
    </div>
  );
}

/** Grade again replaces the saved report only after confirming (FR-011, D-090). */
export function GradeAgain({ onReplace, primary = false }: { onReplace: () => void; primary?: boolean }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className={primary ? 'button-primary' : 'button'} onClick={() => setAsking(true)}>Grade again</button>;
  return (
    <div className="confirm" role="group" aria-label="Confirm grading again">
      <p>Replace the current report? This grades the session again.</p>
      <button type="button" className="button" onClick={onReplace}>Replace</button>
      <button type="button" className="button-ghost" onClick={() => setAsking(false)}>Cancel</button>
    </div>
  );
}
