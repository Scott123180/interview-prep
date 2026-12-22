import { HIRING_SIGNAL_LABELS, type HistoryEntry } from '@interview-prep/shared';
import { Link } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { getRoleSessions } from './api.ts';

const RECENT = 5;
const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const signalOf = (entry: HistoryEntry) => (entry.report.state === 'ready' && entry.report.signal ? HIRING_SIGNAL_LABELS[entry.report.signal] : entry.report.state === 'invalid' ? 'Report unreadable' : 'Not graded');

/** The role's last five sessions with their signal (FR-023). */
export function RecentSessions({ slug }: { slug: string }) {
  const { state } = useApi(() => getRoleSessions(slug), slug);
  const sessions = state.kind === 'ok' ? state.data.sessions.slice(0, RECENT) : [];
  return (
    <section className="card" aria-labelledby="recent-title">
      <h2 id="recent-title">Recent sessions</h2>
      {state.kind === 'loading' && <p className="hint">Loading the sessions…</p>}
      {state.kind === 'error' && <p role="alert" className="status status-error">{state.error.message}</p>}
      {state.kind === 'ok' && sessions.length === 0 && <p className="hint">No sessions for this role yet.</p>}
      {sessions.length > 0 && (
        <ul className="plain-list prep-sessions">
          {sessions.map((s) => (
            <li key={s.id}>
              <Link to={`/history/${encodeURIComponent(s.id)}`}>{dayOf(s.startedAt)}</Link>
              <span>{`${s.type.name} · ${s.round ?? 'No round'}`}</span>
              <span className={s.report.state === 'ready' ? 'tag tag-signal' : 'tag'}>{signalOf(s)}</span>
            </li>
          ))}
        </ul>
      )}
      <Link to={`/history?${new URLSearchParams({ role: slug }).toString()}`}>See all in History</Link>
    </section>
  );
}
