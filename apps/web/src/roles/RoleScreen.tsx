import { type RoleDetail, STAGE_LABELS } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { Tabs } from '../ui/Tabs.tsx';
import { getRole, setArchived } from './api.ts';
import { nextLine } from './format.ts';
import { OverviewPanel } from './OverviewPanel.tsx';
import { PrepPanel } from './PrepPanel.tsx';
import { TimelinePanel } from './TimelinePanel.tsx';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'research', label: 'Research' },
  { id: 'prep', label: 'Prep' },
  { id: 'timeline', label: 'Timeline' },
];
/** Tabs a later feature builds (D-120). */
const COMING: Record<string, string> = { research: 'Company research arrives in M6.' };

function ArchiveControl({ detail, onUpdate, onStatus }: { detail: RoleDetail; onUpdate: (d: RoleDetail) => void; onStatus: (s: string) => void }) {
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const { slug, company, archived } = detail.role;
  async function change(next: boolean) {
    const result = await setArchived(slug, next);
    if (!result.ok) return onStatus(result.error.message);
    if (next) return navigate('/roles', { state: { status: `Archived ${company}.` } });
    onUpdate(result.data);
    onStatus(`Restored ${company}.`);
  }
  if (archived) return <button type="button" className="button" onClick={() => void change(false)}>Restore</button>;
  if (!asking) return <button type="button" className="button-ghost" onClick={() => setAsking(true)}>Archive</button>;
  return (
    <div className="confirm" role="group" aria-label="Confirm archive">
      <p>Archive this role? It leaves the board; its files and timeline stay in your library.</p>
      <button type="button" className="button" onClick={() => void change(true)}>Archive role</button>
      <button type="button" className="button-ghost" onClick={() => setAsking(false)}>Cancel</button>
    </div>
  );
}

function Header({ detail, onUpdate, onStatus }: { detail: RoleDetail; onUpdate: (d: RoleDetail) => void; onStatus: (s: string) => void }) {
  const { role, next } = detail;
  return (
    <div className="screen-header">
      <div>
        <h1 id="screen-title">{role.company}</h1>
        <p className="lead">{[role.title, next ? nextLine(next) : ''].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="actions">
        <span className="tag">{STAGE_LABELS[role.stage]}</span>
        {role.archived && <span className="tag">Archived</span>}
        <Link to={`/roles/${encodeURIComponent(role.slug)}/edit`} className="button">Edit</Link>
        <ArchiveControl detail={detail} onUpdate={onUpdate} onStatus={onStatus} />
      </div>
    </div>
  );
}

function Panels({ detail, onUpdate }: { detail: RoleDetail; onUpdate: (d: RoleDetail) => void }) {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab')! : 'overview';
  return (
    <>
      <Tabs label="Role views" idPrefix="role" tabs={TABS} selected={tab} onSelect={(id) => setParams(id === 'overview' ? {} : { tab: id }, { replace: true })} />
      <div role="tabpanel" id={`role-panel-${tab}`} aria-labelledby={`role-tab-${tab}`} className="role-panel">
        {tab === 'overview' && <OverviewPanel detail={detail} onUpdate={onUpdate} />}
        {tab === 'prep' && <PrepPanel detail={detail} onUpdate={onUpdate} />}
        {tab === 'timeline' && <TimelinePanel detail={detail} onUpdate={onUpdate} />}
        {COMING[tab] && <p className="badge">{COMING[tab]}</p>}
      </div>
    </>
  );
}

function Loaded({ initial }: { initial: RoleDetail }) {
  const passed = (useLocation().state as { status?: string } | null)?.status ?? '';
  const [detail, setDetail] = useState(initial);
  const [status, setStatus] = useState('');
  useDocumentTitle(detail.role.company);
  return (
    <>
      <Header detail={detail} onUpdate={setDetail} onStatus={setStatus} />
      <p role="status" className="status">{status || passed}</p>
      <Panels detail={detail} onUpdate={setDetail} />
    </>
  );
}

/** Role detail (wireframe `role`): Overview, Prep (011) and Timeline; Research later (FR-012). */
export function RoleScreen() {
  const slug = useParams().slug!;
  const { state } = useApi(() => getRole(slug), slug);
  return (
    <section className="screen" aria-labelledby="screen-title">
      <Link to="/roles" className="back-link">← Roles</Link>
      {state.kind === 'loading' && <p className="hint">Loading the role…</p>}
      {state.kind === 'error' && state.error.code === 'not_found' && <><h1 id="screen-title">Role not found</h1><p className="hint">{state.error.message}</p></>}
      {state.kind === 'error' && state.error.code !== 'not_found' && <p role="alert" className="status status-error">{state.error.message}</p>}
      {state.kind === 'ok' && <Loaded key={slug} initial={state.data} />}
    </section>
  );
}
