import type { SessionView } from '@interview-prep/shared';
import { Link, useParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { getSession } from './api.ts';

const STATUS: Record<SessionView['status'], string> = { active: 'In progress', completed: 'Completed', 'ended-early': 'Ended early', interrupted: 'Interrupted' };

function duration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

function Saved({ view }: { view: SessionView }) {
  useDocumentTitle('Session saved');
  const count = view.questions.length;
  const facts = [view.labels.type, view.labels.persona, view.labels.level, `${count} ${count === 1 ? 'question' : 'questions'}`, duration(view.elapsedMs), STATUS[view.status]];
  return (
    <>
      <h1 id="screen-title">Session saved</h1>
      <ul className="tag-list" aria-label="About this session">{facts.map((f) => <li key={f} className="tag">{f}</li>)}</ul>
      {count > 0 && (
        <section className="card" aria-labelledby="asked-title">
          <h2 id="asked-title">Questions asked</h2>
          <ol className="plain-list">{view.questions.map((q) => <li key={q.id}>{q.title}</li>)}</ol>
        </section>
      )}
      <p className="hint">Transcript saved to <code>{view.file}</code></p>
      <section className="card card-muted" aria-labelledby="report-title">
        <h2 id="report-title">Feedback report</h2>
        <p className="hint">Grading against the rubric arrives in the next feature (007): hiring signal, per-question review and a stronger outline.</p>
        <p className="badge">Coming next in M2</p>
      </section>
      <div className="actions">
        <Link className="button-primary" to="/practice" state={{ setup: view.setup }}>Practice again</Link>
        <Link className="button" to="/practice">Back to Practice</Link>
      </div>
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

/** After a session: what was covered, where it is saved, and the report placeholder (FR-025). */
export function SessionSavedScreen() {
  const id = useParams().id ?? '';
  const { state } = useApi(() => getSession(id), id);
  return (
    <section className="screen" aria-labelledby="screen-title">
      {state.kind === 'loading' && <p className="hint">Loading the session…</p>}
      {state.kind === 'error' && <NotFound message={state.error.message} />}
      {state.kind === 'ok' && <Saved view={state.data} />}
    </section>
  );
}
