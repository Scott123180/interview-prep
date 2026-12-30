import { type ReadinessView, type RoleList, type RoleSummary, type Stage, STAGE_LABELS } from '@interview-prep/shared';
import { type DragEvent, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { dataOf, useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { ReadinessLabel } from '../ui/ReadinessLabel.tsx';
import { getPlanReadiness, getRoles, setArchived, setStage } from './api.ts';
import { countsOf, type Lane, lanesOf, readinessByLayer } from './board.ts';
import { DRAG_TYPE, RoleCard } from './RoleCard.tsx';

type Move = (role: RoleSummary, stage: Stage) => void;
type Readiness = ReadonlyMap<string, ReadinessView>;

function LaneSection({ lane, onMove, roles, readiness }: { lane: Lane; onMove: Move; roles: readonly RoleSummary[]; readiness: Readiness }) {
  const [over, setOver] = useState(false);
  const headingId = `lane-${lane.stage}`;
  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    const role = roles.find((r) => r.slug === event.dataTransfer.getData(DRAG_TYPE));
    if (role) onMove(role, lane.stage);
  }
  return (
    <section className={over ? 'lane lane-over' : 'lane'} aria-labelledby={headingId}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
      <h2 id={headingId} className="lane-title">{lane.label} <span className="chip-count">{lane.roles.length}</span></h2>
      {lane.roles.length === 0 ? <p className="hint">None yet</p> : <ul className="lane-cards">{lane.roles.map((r) => <RoleCard key={r.slug} role={r} readiness={readiness.get(r.slug)} onMove={onMove} />)}</ul>}
    </section>
  );
}

function Archived({ roles, onRestore }: { roles: RoleSummary[]; onRestore: (role: RoleSummary) => void }) {
  const [open, setOpen] = useState(false);
  if (roles.length === 0) return null;
  return (
    <div className="archived">
      <button type="button" className="button-ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{`${open ? 'Hide' : 'Show'} archived (${roles.length})`}</button>
      {open && (
        <section aria-label="Archived roles">
          <ul className="plain-list">
            {roles.map((r) => (
              <li key={r.slug} className="archived-row">
                <Link to={`/roles/${encodeURIComponent(r.slug)}`}>{r.company}</Link> <span className="hint">{r.title}</span>
                <button type="button" className="button-ghost" aria-label={`Restore ${r.company}`} onClick={() => onRestore(r)}>Restore</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Issues({ issues }: { issues: RoleList['issues'] }) {
  if (issues.length === 0) return null;
  return (
    <div className="notice-warning">
      <p>Some role files could not be read:</p>
      <ul className="issue-list">{issues.map((i) => <li key={i.file}>{`${i.file}: ${i.field}: ${i.message}`}</li>)}</ul>
    </div>
  );
}

function Foundation({ readiness }: { readiness: ReadinessView | undefined }) {
  if (!readiness) return null;
  return <p className="hint">Foundation readiness <ReadinessLabel readiness={readiness} /> <Link to="/plan">Open plan</Link></p>;
}

function Board({ list, readiness, onMove, onRestore }: { list: RoleList; readiness: Readiness; onMove: Move; onRestore: (role: RoleSummary) => void }) {
  if (!list.library) return <p className="hint">Choose a library folder in Settings to keep your roles. <Link to="/settings">Open Settings</Link></p>;
  const shown = list.roles.filter((r) => !r.archived);
  return (
    <>
      <Issues issues={list.issues} />
      <Foundation readiness={readiness.get('foundation')} />
      {shown.length === 0 && <p className="hint">Add the first role you&apos;re pursuing.</p>}
      <div className="board">{lanesOf(list.roles).map((lane) => <LaneSection key={lane.stage} lane={lane} onMove={onMove} roles={list.roles} readiness={readiness} />)}</div>
      <p className="hint">Drag a card to another stage, or choose its stage from the list on the card.</p>
      <Archived roles={list.roles.filter((r) => r.archived)} onRestore={onRestore} />
    </>
  );
}

/** Roles (wireframe `roles`): the pipeline board with a lane per stage (FR-007–FR-011). */
export function RolesScreen() {
  useDocumentTitle('Roles');
  const passed = (useLocation().state as { status?: string } | null)?.status ?? '';
  const { state, reload } = useApi(getRoles);
  // The board waits for the plan too, so readiness labels do not pop in after it (013).
  const planState = useApi(getPlanReadiness).state;
  const plan = dataOf(planState);
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  async function run(action: Promise<{ ok: boolean; error?: { message: string } }>, done: string) {
    const result = await action;
    setStatus(result.ok ? { text: done, error: false } : { text: result.error?.message ?? '', error: true });
    if (result.ok) reload();
  }
  const move: Move = (role, stage) => {
    if (stage !== role.stage) void run(setStage(role.slug, stage), `Moved ${role.company} to ${STAGE_LABELS[stage]}.`);
  };
  const restore = (role: RoleSummary) => void run(setArchived(role.slug, false), `Restored ${role.company}.`);
  const list = state.kind === 'ok' && planState.kind !== 'loading' ? state.data : undefined;
  const counts = list ? countsOf(list.roles) : undefined;
  return (
    <section className="screen" aria-labelledby="screen-title">
      <div className="screen-header">
        <div>
          <h1 id="screen-title">Roles</h1>
          {counts && <p className="hint">{`${counts.active} active · ${counts.closed} closed`}</p>}
        </div>
        {list?.library && (
          <div className="actions">
            <Link to="/offers" className="button">Compare offers</Link>
            <Link to="/roles/new" className="button-primary">Add role</Link>
          </div>
        )}
      </div>
      <p role="status" className={status?.error ? 'status status-error' : 'status'}>{status?.text ?? passed}</p>
      {(state.kind === 'loading' || (state.kind === 'ok' && !list)) && <p className="hint">Loading your roles…</p>}
      {state.kind === 'error' && <p role="alert" className="status status-error">{state.error.message}</p>}
      {list && <Board list={list} readiness={readinessByLayer(plan?.plan?.readiness ?? [])} onMove={move} onRestore={restore} />}
    </section>
  );
}
