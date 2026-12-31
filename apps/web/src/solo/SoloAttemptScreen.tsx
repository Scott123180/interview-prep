import { formatClock, LANGUAGE_NAMES, LANGUAGES, resultFacts, SOLO_RESULT_LABELS, type SoloAttemptView } from '@interview-prep/shared';
import { Link, useParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { CodeView, TestResults } from '../coding/index.ts';
import { DeleteSession } from '../history/index.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { getAttempt } from './api.ts';
import { ReviewCard } from './ResultPanel.tsx';

const when = (iso: string) => new Date(iso).toLocaleString('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** What was used: hints with their times, Show approach, the reference (FR-028, FR-032). */
function HelpUsed({ attempt }: { attempt: SoloAttemptView }) {
  return (
    <section className="card" aria-labelledby="help-title">
      <h2 id="help-title">Hints and help</h2>
      {attempt.hints.length === 0 ? <p className="hint">No hints used.</p> : (
        <ol className="plain-list hint-list">{attempt.hints.map((h) => <li key={h.rung}><span className="hint">Hint {h.rung} · {formatClock(h.atMs)}</span><p>{h.text}</p></li>)}</ol>
      )}
      {attempt.approachAtMs !== null && <p>Show approach at {formatClock(attempt.approachAtMs)}.</p>}
      {attempt.referenceAtMs !== null && <p>Reference solution seen at {formatClock(attempt.referenceAtMs)}.</p>}
    </section>
  );
}

function Loaded({ attempt }: { attempt: SoloAttemptView }) {
  useDocumentTitle(`Solo coding — ${attempt.title}`);
  const languages = LANGUAGES.filter((l) => attempt.code[l] !== undefined);
  return (
    <>
      <h1 id="screen-title">Solo coding — {attempt.title}</h1>
      <p className="hint">{when(attempt.startedAt)} · {LANGUAGE_NAMES[attempt.language]} · time {formatClock(attempt.timeMs)}</p>
      <p className={attempt.solved ? 'status status-success' : 'status'}>{SOLO_RESULT_LABELS[attempt.result]} · {resultFacts(attempt)}</p>
      <div className="actions"><Link className="button" to={`/solo/${encodeURIComponent(attempt.question)}`}>Solve this problem</Link></div>
      {languages.map((l) => <CodeView key={l} language={l} code={attempt.code[l]} />)}
      {(attempt.lastSubmit ?? attempt.lastRun) && <TestResults run={attempt.lastSubmit ?? attempt.lastRun} running={false} title="Test results" />}
      <HelpUsed attempt={attempt} />
      {attempt.review && <ReviewCard attempt={attempt} busy={false} error="" />}
      <DeleteSession id={attempt.id} startedAt={attempt.startedAt} />
    </>
  );
}

/** A solo attempt, read-only, from History (FR-042). */
export function SoloAttemptScreen() {
  const id = useParams().id ?? '';
  const { state } = useApi(() => getAttempt(id), id);
  return (
    <section className="screen" aria-labelledby="screen-title">
      <Link to="/history" className="back-link">← History</Link>
      {state.kind === 'loading' && <p className="hint">Loading the attempt…</p>}
      {state.kind === 'error' && <><h1 id="screen-title">Attempt not found</h1><p>{state.error.message}</p></>}
      {state.kind === 'ok' && <Loaded attempt={state.data} />}
    </section>
  );
}
