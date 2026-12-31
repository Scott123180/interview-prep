import { type CodingView, type DesignView, HIRING_SIGNAL_LABELS, type FeedbackView, type LoopLink } from '@interview-prep/shared';
import { Link, Navigate, useParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { CodeView, TestResults } from '../coding/index.ts';
import { DiagramView } from '../design/index.ts';
import { screenTitle, SessionFacts } from '../feedback/index.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { SessionDelivery } from '../voice/index.ts';
import { getSession } from './api.ts';
import { DeleteSession } from './DeleteSession.tsx';
import { TranscriptSections } from './TranscriptSections.tsx';

/** The report, or the way to get one (FR-016). */
function ReportCard({ view }: { view: FeedbackView }) {
  const to = `/feedback/${encodeURIComponent(view.session.id)}`;
  let body;
  if (view.state === 'ready' && view.report) {
    body = (
      <>
        <p className="signal-verdict">{`${HIRING_SIGNAL_LABELS[view.report.signal]} at ${view.report.level.name}`}</p>
        <div className="actions"><Link className="button-primary" to={to}>See feedback report</Link></div>
      </>
    );
  } else if (view.state === 'grading') body = <p>Grading is running. <Link to={to}>See progress</Link></p>;
  else if (view.state === 'invalid') body = <p>The report file cannot be read. <Link to={to}>Open the report</Link></p>;
  else if (view.blocked) body = <p className="hint">{view.blocked}</p>;
  else body = <div className="actions"><Link className="button-primary" to={to} state={{ grade: true }}>Grade this session</Link></div>;
  return (
    <section className="card" aria-labelledby="report-title">
      <h2 id="report-title">Feedback</h2>
      {body}
    </section>
  );
}

/** A coding round's final code (read-only) and its final test results, before the transcript (021 FR-022). */
function CodingCards({ coding }: { coding: CodingView }) {
  return (
    <>
      <CodeView language={coding.language} code={coding.code[coding.language]} />
      <TestResults run={coding.final ?? coding.lastRun} running={false} title="Test results" />
    </>
  );
}

/** A system design round's final diagram (read-only) and notes, before the transcript (FR-023). */
function DesignCards({ id, design }: { id: string; design: DesignView }) {
  return (
    <>
      <DiagramView id={id} diagram={design.diagram} />
      <section className="card" aria-labelledby="design-notes-title">
        <h2 id="design-notes-title">Notes</h2>
        {design.notes.trim() ? <p className="scratchpad-text">{design.notes}</p> : <p className="hint">No notes.</p>}
      </section>
    </>
  );
}

function Scratchpad({ text }: { text: string }) {
  return (
    <section className="card" aria-labelledby="scratchpad-title">
      <h2 id="scratchpad-title">Scratchpad</h2>
      {text ? <p className="scratchpad-text">{text}</p> : <p className="hint">Your scratchpad was empty.</p>}
    </section>
  );
}

/** A loop round names its loop (023, FR-020). */
function LoopNote({ link }: { link: LoopLink }) {
  return <p>Part of a full loop: <Link to={`/loops/${encodeURIComponent(link.id)}`}>{`round ${link.round} of ${link.of}`}</Link></p>;
}

function Loaded({ view }: { view: FeedbackView }) {
  const { session } = view;
  useDocumentTitle(screenTitle(session));
  return (
    <>
      <SessionFacts session={session} />
      {session.setup.loop && <LoopNote link={session.setup.loop} />}
      <ReportCard view={view} />
      <SessionDelivery session={session} />
      {session.design && <DesignCards id={session.id} design={session.design} />}
      {session.coding && <CodingCards coding={session.coding} />}
      <h2>Transcript</h2>
      <TranscriptSections session={session} report={view.report} missing={view.missingQuestions} />
      {!session.design && !session.coding && <Scratchpad text={session.scratchpad} />}
      <DeleteSession id={session.id} startedAt={session.startedAt} />
    </>
  );
}

function NotFound({ message }: { message: string }) {
  useDocumentTitle('Session not found');
  return (
    <>
      <h1 id="screen-title">Session not found</h1>
      <p>{message}</p>
      <p><Link to="/history">Back to History</Link></p>
    </>
  );
}

/** One past session: facts, report, transcript, scratchpad, delete (contracts/ui.md). */
export function SessionScreen() {
  const id = useParams().id ?? '';
  const { state } = useApi(() => getSession(id), id);
  return (
    <section className="screen" aria-labelledby="screen-title">
      <Link to="/history" className="back-link">← History</Link>
      {state.kind === 'loading' && <p className="hint">Loading the session…</p>}
      {/* A solo coding attempt (036) has its own read-only view; links that only know the id land here. */}
      {state.kind === 'error' && state.error.code === 'not_interview' && <Navigate to={`/history/solo/${encodeURIComponent(id)}`} replace />}
      {state.kind === 'error' && state.error.code !== 'not_interview' && <NotFound message={state.error.message} />}
      {state.kind === 'ok' && <Loaded view={state.data} />}
    </section>
  );
}
