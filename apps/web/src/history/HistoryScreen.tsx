import type { HistoryList } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { Tabs } from '../ui/Tabs.tsx';
import { getHistory } from './api.ts';
import { HistoryFilters } from './HistoryFilters.tsx';
import { paramsFromQuery, queryFromParams, type QueryState } from './query.ts';
import { SessionList } from './SessionList.tsx';

const TABS = [
  { id: 'sessions', label: 'Sessions' },
  { id: 'trends', label: 'Trends' },
];

function Empty({ list, onClear }: { list: HistoryList; onClear: () => void }) {
  if (!list.library) return <p className="hint">Choose a library folder in Settings to keep your sessions. <Link to="/settings">Open Settings</Link></p>;
  if (list.total === 0) return <p className="hint">No sessions yet. <Link to="/practice">Start a mock interview</Link></p>;
  return (
    <div className="actions">
      <p className="hint">No session matches these filters.</p>
      <button type="button" className="button-primary" onClick={onClear}>Clear filters</button>
    </div>
  );
}

function Issues({ issues }: { issues: HistoryList['issues'] }) {
  if (issues.length === 0) return null;
  return (
    <div className="notice-warning">
      <p>Some session files could not be read:</p>
      <ul className="issue-list">{issues.map((i) => <li key={i.file}>{`${i.file}: ${i.field}: ${i.message}`}</li>)}</ul>
    </div>
  );
}

function Results({ list, onClear }: { list: HistoryList; onClear: () => void }) {
  const count = list.sessions.length;
  const noun = list.total === 1 ? 'session' : 'sessions';
  return (
    <>
      <Issues issues={list.issues} />
      {count > 0 && <p className="hint">{count === list.total ? `${count} ${noun}` : `${count} of ${list.total} ${noun}`}</p>}
      {count === 0 ? <Empty list={list} onClear={onClear} /> : <SessionList sessions={list.sessions} now={new Date()} />}
    </>
  );
}

/** The Sessions tab: filters and search kept in the address (FR-011), and the week list. */
function SessionsPanel() {
  const [params, setParams] = useSearchParams();
  const query = queryFromParams(params);
  const search = paramsFromQuery(query).toString();
  const { state } = useApi(() => getHistory(search), search);
  const update = (next: QueryState) => setParams(paramsFromQuery(next), { replace: true });
  const options = state.kind === 'ok' ? state.data.options : { types: [], subcategories: [], personas: [], roles: [] };
  return (
    <>
      <HistoryFilters query={query} options={options} onChange={update} />
      {state.kind === 'loading' && <p className="hint">Loading your sessions…</p>}
      {state.kind === 'error' && <p role="alert" className="status status-error">{state.error.message}</p>}
      {state.kind === 'ok' && <Results list={state.data} onClear={() => update({})} />}
    </>
  );
}

/** History (wireframe `history`): the Sessions tab now, Trends in M8 (D-103). */
export function HistoryScreen() {
  useDocumentTitle('History');
  const [tab, setTab] = useState('sessions');
  const status = (useLocation().state as { status?: string } | null)?.status ?? '';
  return (
    <section className="screen" aria-labelledby="screen-title">
      <h1 id="screen-title">History</h1>
      <Tabs label="History views" idPrefix="history" tabs={TABS} selected={tab} onSelect={setTab} />
      <p role="status" className="status">{status}</p>
      <div role="tabpanel" id={`history-panel-${tab}`} aria-labelledby={`history-tab-${tab}`} className="history-panel">
        {tab === 'sessions' ? (
          <SessionsPanel />
        ) : (
          <div className="card card-muted">
            <p className="hint">Charts of your scores and delivery arrive in M8.</p>
            <p className="badge">Coming in M8</p>
          </div>
        )}
      </div>
    </section>
  );
}
