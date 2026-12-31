import type { HistoryList } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { Tabs } from '../ui/Tabs.tsx';
import { getHistory } from './api.ts';
import { HistoryFilters } from './HistoryFilters.tsx';
import { paramsFromQuery, queryFromParams, type QueryState } from './query.ts';
import { recordsOf } from './records.ts';
import { SessionList } from './SessionList.tsx';
import { summaryText } from './summary.ts';
import { TrendsPanel } from './TrendsPanel.tsx';

const TABS = [
  { id: 'sessions', label: 'Sessions' },
  { id: 'trends', label: 'Trends' },
];

function Empty({ list, onClear }: { list: HistoryList; onClear: () => void }) {
  if (!list.library) return <p className="hint">Choose a library folder in Settings to keep your sessions. <Link to="/settings">Open Settings</Link></p>;
  if (list.total === 0 && list.chatTotal === 0) return <p className="hint">No sessions yet. <Link to="/practice">Start a mock interview</Link></p>;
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

function Results({ list, query, onClear }: { list: HistoryList; query: QueryState; onClear: () => void }) {
  const records = recordsOf(list);
  return (
    <>
      <Issues issues={list.issues} />
      {records.length > 0 && <p className="hint">{summaryText(list, query)}</p>}
      {records.length === 0 ? <Empty list={list} onClear={onClear} /> : <SessionList records={records} now={new Date()} plan={list.plan} />}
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
  const plan = state.kind === 'ok' ? state.data.plan : null;
  return (
    <>
      <HistoryFilters query={query} options={options} plan={plan} onChange={update} />
      {state.kind === 'loading' && <p className="hint">Loading your sessions…</p>}
      {state.kind === 'error' && <p role="alert" className="status status-error">{state.error.message}</p>}
      {state.kind === 'ok' && <Results list={state.data} query={query} onClear={() => update({})} />}
    </>
  );
}

/** History (wireframe `history`): the Sessions tab (008) and the Trends tab (022). */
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
          <TrendsPanel />
        )}
      </div>
    </section>
  );
}
