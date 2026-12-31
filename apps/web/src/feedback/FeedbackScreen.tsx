import type { FeedbackView } from '@interview-prep/shared';
import { Link, useLocation, useParams } from 'react-router';
import { useDocumentTitle } from '../shell/index.ts';
import { Blocked, FailurePanel, GradeAgain, GradePrompt, GradingPanel } from './GradingPanels.tsx';
import { CodingReview } from './CodingReview.tsx';
import { DesignReview } from './DesignReview.tsx';
import { QuestionReview } from './QuestionReview.tsx';
import { SmallTalkPanel } from './SmallTalkPanel.tsx';
import { NextSteps, ReportSource, RubricPanel, SignalPanel } from './ReportPanels.tsx';
import { screenTitle, SessionFacts } from './SessionFacts.tsx';
import { ListenToFeedback } from '../speech/index.ts';
import { SessionDelivery } from '../voice/index.ts';
import { RehearsalPanel } from '../stories/index.ts';
import { type FeedbackState, useFeedback } from './useFeedback.ts';

type Grade = (replace: boolean) => void;

function Report({ view, retryPrimary, grade }: { view: FeedbackView; retryPrimary: boolean; grade: Grade }) {
  const report = view.report!;
  const weakest = [...report.questions].sort((a, b) => a.score - b.score || a.number - b.number)[0]?.number;
  return (
    <>
      <ReportSource report={report} />
      <div className="report-grid">
        <SignalPanel report={report} />
        <RubricPanel report={report} />
      </div>
      {report.smallTalk && <SmallTalkPanel smallTalk={report.smallTalk} />}
      <ListenToFeedback report={report} />
      {report.story && <RehearsalPanel report={report} session={view.session} />}
      {report.design && <DesignReview design={report.design} />}
      {report.coding && <CodingReview coding={report.coding} code={view.session.coding?.code[report.coding.language]} />}
      <h2>Your answers</h2>
      {report.questions.map((q) => (
        <QuestionReview key={q.number} question={q} session={view.session} exists={!view.missingQuestions.includes(q.id)} primary={retryPrimary && q.number === weakest} />
      ))}
      <NextSteps steps={report.nextSteps} session={view.session.id} />
      <p className="hint">Report saved to <code>{view.file}</code></p>
      <div className="actions">
        <GradeAgain onReplace={() => grade(true)} />
        <Link className="button-ghost" to="/practice" state={{ setup: view.session.setup }}>Practice again</Link>
      </div>
    </>
  );
}

/** What the screen shows for the view's state (contracts/ui.md). */
function Body({ state, grade }: { state: FeedbackState & { view: FeedbackView }; grade: Grade }) {
  const { view, grading, error } = state;
  if (grading) return <GradingPanel step={grading} grader={view.grader} />;
  if (view.blocked && view.state !== 'ready') return <Blocked reason={view.blocked} />;
  return (
    <>
      {error && <p role="alert" className="status status-error">{error}</p>}
      {view.failure && <FailurePanel message={view.failure.message} detail={view.failure.detail} onRetry={() => grade(view.state !== 'none')} />}
      {view.state === 'none' && !view.failure && <GradePrompt view={view} onGrade={() => grade(false)} />}
      {view.state === 'invalid' && view.issue && (
        <div className="actions">
          <p role="alert" className="status status-error">{`${view.issue.file}: ${view.issue.field}: ${view.issue.message}`}</p>
          <GradeAgain primary onReplace={() => grade(true)} />
        </div>
      )}
      {view.state === 'ready' && <Report view={view} retryPrimary={!view.failure} grade={grade} />}
    </>
  );
}

function Loaded({ state, grade }: { state: FeedbackState & { view: FeedbackView }; grade: Grade }) {
  useDocumentTitle(screenTitle(state.view.session));
  return (
    <>
      <SessionFacts session={state.view.session} />
      <SessionDelivery session={state.view.session} />
      <Body state={state} grade={grade} />
    </>
  );
}

function NotFound({ message }: { message: string }) {
  useDocumentTitle('Session not found');
  return (
    <>
      <h1 id="screen-title">Session not found</h1>
      <p>{message}</p>
      <p><Link to="/practice">Back to Practice</Link></p>
    </>
  );
}

/** The feedback report (wireframe `feedback`), replacing 006's "Session saved" page (FR-020). */
export function FeedbackScreen() {
  const id = useParams().id ?? '';
  const auto = (useLocation().state as { grade?: boolean } | null)?.grade === true;
  const { state, grade } = useFeedback(id, auto);
  const { view } = state;
  return (
    <section className="screen" aria-labelledby="screen-title">
      {state.loadError && <NotFound message={state.loadError} />}
      {!state.loadError && !view && <p className="hint">Loading the session…</p>}
      {view && <Loaded state={{ ...state, view }} grade={(replace) => void grade(replace)} />}
    </section>
  );
}
