import type { LoopLink, LoopView, SessionView } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { dataOf, useApi } from '../api/useApi.ts';
import { getLoop, startNextRound } from './api.ts';

export const loopPage = (id: string) => `/loops/${encodeURIComponent(id)}`;
/** The feedback screen grades on arrival from here (D-098, D-379). */
const GRADE = { grade: true };

function NextAction({ loop, onStart, busy }: { loop: LoopView; onStart: () => void; busy: boolean }) {
  const next = loop.next === null ? undefined : loop.rounds[loop.next - 1];
  if (next && loop.running === null) {
    return <button type="button" className="button-primary" onClick={onStart} disabled={busy}>{busy ? `Starting round ${next.number}…` : `Start round ${next.number}: ${next.name}`}</button>;
  }
  return loop.finished ? <Link className="button-primary" to={loopPage(loop.id)}>See the loop report</Link> : null;
}

/** The between-rounds panel of a loop round (contracts/ui.md, FR-013, FR-014): the next round first. */
export function LoopEnding({ view, link }: { view: SessionView; link: LoopLink }) {
  const navigate = useNavigate();
  const loop = useApi(() => getLoop(link.id), `${link.id}|${view.id}|${view.status}`);
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });
  const data = dataOf(loop.state);
  async function start() {
    setState({ busy: true });
    const result = await startNextRound(link.id);
    if (result.ok) return navigate(`/live/${encodeURIComponent(result.data.session.id)}`);
    setState({ busy: false, error: result.error.message });
  }
  const done = data ? data.finished : link.round === link.of;
  return (
    <div className="card loop-ending">
      {view.status === 'interrupted' && <p className="notice-warning">This round was interrupted when the app stopped. Its transcript is saved.</p>}
      <p className="status">{done ? 'Loop complete.' : `Round ${link.round} of ${link.of} done.`}</p>
      {loop.state.kind === 'error' && <p role="alert" className="status status-error">{loop.state.error.message}</p>}
      <div className="actions">
        {data && <NextAction loop={data} onStart={() => void start()} busy={state.busy} />}
        {!(data?.finished) && <Link to={loopPage(link.id)}>Loop overview</Link>}
        <Link to={`/feedback/${encodeURIComponent(view.id)}`} state={GRADE}>See this round's feedback</Link>
      </div>
      {state.error && <p role="alert" className="status status-error">{state.error}</p>}
    </div>
  );
}
