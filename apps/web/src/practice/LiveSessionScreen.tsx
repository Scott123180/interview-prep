import type { SessionView } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useDocumentTitle } from '../shell/index.ts';
import { AnswerBox } from './AnswerBox.tsx';
import { AnswerShapePanel } from './AnswerShapePanel.tsx';
import { Conversation } from './Conversation.tsx';
import { ScratchpadPanel } from './ScratchpadPanel.tsx';
import { SessionHeader } from './SessionHeader.tsx';
import { canStart, useLiveSession } from './useLiveSession.ts';

const STAR_TYPES = new Set(['behavioral', 'people-management']);
const sessionPage = (id: string) => `/feedback/${encodeURIComponent(id)}`;
/** The feedback screen grades at once when reached from the end of an interview (007, D-098). */
const GRADE = { grade: true };

function blockedReason(view: SessionView, streaming: boolean): string | undefined {
  if (view.status !== 'active') return 'The interview has ended.';
  if (view.paused) return 'Paused. Press Resume to continue.';
  if (streaming || view.busy || view.phase === 'interviewer') return 'The interviewer is replying…';
  return undefined;
}

function Ending({ view }: { view: SessionView }) {
  if (view.status === 'interrupted') {
    return <p className="notice-warning">This session was interrupted when the app stopped. Its transcript is saved. <Link to={sessionPage(view.id)}>See your session</Link></p>;
  }
  return (
    <div className="card actions">
      <p className="status">{view.status === 'completed' ? 'Interview complete.' : 'This interview has ended.'}</p>
      <Link className="button-primary" to={sessionPage(view.id)} state={GRADE}>See your feedback</Link>
    </div>
  );
}

/** A failed interviewer turn: the plain message and Try again (FR-022). */
function FailureNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="notice-warning live-failure">
      <p>{message}</p>
      <button type="button" className="button" onClick={onRetry}>Try again</button>
    </div>
  );
}

/**
 * What went wrong with the last request. A failed turn, or a turn request that failed before the
 * interviewer started (the session waits for a turn nobody runs), gets Try again (FR-022).
 */
function TurnProblem({ view, error, streaming, onRetry }: { view: SessionView; error: string; streaming: boolean; onRetry: () => void }) {
  if (view.failure && !streaming) return <FailureNotice message={view.failure.message} onRetry={onRetry} />;
  if (error && !streaming && canStart(view)) return <FailureNotice message={error} onRetry={onRetry} />;
  return error ? <p role="alert" className="status status-error">{error}</p> : null;
}

/** The answers already sent for the current question (for the answer shape, FR-018). */
const answeredSoFar = (view: SessionView) =>
  view.transcript.filter((e) => e.speaker === 'you' && e.question === view.questionNumber).map((e) => e.text).join('\n');

function Live({ id }: { id: string }) {
  const navigate = useNavigate();
  const live = useLiveSession(id);
  const [draft, setDraft] = useState('');
  const { view, viewAt, streaming, sentAnswer, error } = live.state;
  useDocumentTitle(view ? `${view.labels.type} interview` : 'Interview');
  if (!view) return live.state.loadError ? <p role="alert" className="status status-error">{live.state.loadError}</p> : <p className="hint">Loading the interview…</p>;
  async function end() {
    if (!window.confirm('End the interview now? Your transcript is saved.')) return;
    if (await live.end()) navigate(sessionPage(id), { state: GRADE });
  }
  return (
    <>
      <SessionHeader view={view} viewAt={viewAt} busy={streaming !== null || view.busy} onPause={() => void live.pause()} onResume={() => void live.resume()} onEnd={() => void end()} />
      <div className="live-layout">
        <div className="live-main-column">
          <Conversation entries={view.transcript} streaming={streaming} sentAnswer={sentAnswer} />
          <TurnProblem view={view} error={error} streaming={streaming !== null} onRetry={() => void live.retry()} />
          {view.status === 'active' ? <AnswerBox blocked={blockedReason(view, streaming !== null)} onSend={live.send} draft={draft} setDraft={setDraft} /> : <Ending view={view} />}
        </div>
        <aside className="live-side" aria-label="Your notes">
          <AnswerShapePanel answered={answeredSoFar(view)} draft={draft} star={STAR_TYPES.has(view.setup.type)} />
          <ScratchpadPanel id={view.id} initial={view.scratchpad} />
        </aside>
      </div>
    </>
  );
}

/** Live typed interview in focus mode: no app navigation (wireframe `live-behavioral`, FR-012). */
export function LiveSessionScreen() {
  const id = useParams().id ?? '';
  return (
    <main id="main" tabIndex={-1} className="live-screen" aria-labelledby="screen-title">
      <Live id={id} />
    </main>
  );
}
