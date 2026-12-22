import type { ChangeEntry, ItemState, LayerView, PlanBody, PlanView, Rules } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import type { RequestError, Result } from '../api/request.ts';
import { useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { getPlan, saveRules, setItemStatus, undoInboxChange, undoPlanChange } from './api.ts';
import { ChangesCard } from './ChangesCard.tsx';
import { dayOf, layerNext, planSubtitle, shortDate } from './format.ts';
import { itemLink } from './PlanItemRow.tsx';
import { ReadinessCard } from './ReadinessCard.tsx';
import { RulesCard } from './RulesCard.tsx';
import { ScheduleCard } from './ScheduleCard.tsx';
import { WeekCard } from './WeekCard.tsx';

const ROLE_STATE_NOTES = { closed: 'This role is closed.', archived: 'This role is archived.', missing: 'Role not found.' } as const;

function Layers({ plan }: { plan: PlanBody }) {
  return (
    <>
      <ul className="plan-layers" aria-label="Layers">
        {plan.layers.map((l) => (
          <li key={l.id} className="card">
            <strong>{l.name}</strong>{l.title && <span className="hint">{` · ${l.title}`}</span>}
            <p className="hint">{l.summary}</p>
            {l.kind === 'role' && <p className="hint">{layerNext(l.next)}</p>}
            <p className="hint">{`~${l.share}% of time`}</p>
            {l.roleState && l.roleState !== 'active' && <p className="notice-warning">{ROLE_STATE_NOTES[l.roleState]}</p>}
          </li>
        ))}
      </ul>
      {plan.notInPlan.length > 0 && <p className="hint">{`Not in this plan: ${plan.notInPlan.map((r) => r.name).join(', ')}.`}</p>}
    </>
  );
}

function LayerFilter({ layers, chosen, onChoose }: { layers: readonly LayerView[]; chosen: string; onChoose: (id: string) => void }) {
  const options = [{ id: 'all', name: 'All' }, ...layers.map((l) => ({ id: l.id, name: l.name }))];
  return (
    <div className="toggle-group" role="group" aria-label="Show">
      {options.map((o) => <button key={o.id} type="button" className="button button-small" aria-pressed={chosen === o.id} onClick={() => onChoose(o.id)}>{o.name}</button>)}
    </div>
  );
}

/** The first to-do item of this week with a practice link. */
function StartLink({ plan }: { plan: PlanBody }) {
  const week = plan.weeks.find((w) => w.current);
  const first = week?.items.map((i) => ({ i, link: itemLink(i, plan.layers) })).find((x) => x.i.status === 'todo' && x.link);
  return first ? <Link to={first.link!} className="button button-primary">{`Start: ${first.i.title}`}</Link> : null;
}

function Header({ plan }: { plan: PlanBody }) {
  return (
    <header className="screen-header">
      <div>
        <h1 id="screen-title">Prep plan</h1>
        <p className="hint">{planSubtitle(plan.layers.length, plan.weeklyMinutes)}</p>
        {plan.ended && <p className="notice-warning">{`This plan ended on ${shortDate(plan.end)}.`}</p>}
      </div>
      <div className="header-actions">
        <StartLink plan={plan} />
        <Link to="/plan/start" className="button">Revise plan</Link>
      </div>
    </header>
  );
}

/** Writes answer the whole view; one at a time, with their errors and status line. */
function usePlanWrites(initial: PlanView) {
  const [view, setView] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<RequestError | null>(null);
  // A re-plan applied on the catch-up screen arrives with its status line (014).
  const arrived = (useLocation().state as { status?: string } | null)?.status;
  const [status, setStatus] = useState(arrived ?? '');
  async function run(write: () => Promise<Result<PlanView>>, done = ''): Promise<RequestError | null> {
    setBusy(true);
    const result = await write();
    setBusy(false);
    setError(result.ok ? null : result.error);
    if (result.ok) {
      setView(result.data);
      setStatus(done);
    }
    return result.ok ? null : result.error;
  }
  const onStatus = (id: string, s: ItemState) => void run(() => setItemStatus(id, s));
  const onUndo = (c: ChangeEntry) => void run(() => (c.source === 'inbox' ? undoInboxChange(c.id) : undoPlanChange(c.id)), `Undid: ${c.summary}`);
  const onRules = (r: Rules) => run(() => saveRules(r), 'Saved the plan rules.');
  return { view, busy, error, status, onStatus, onUndo, onRules };
}

function Plan({ initial }: { initial: PlanView }) {
  const w = usePlanWrites(initial);
  const [params, setParams] = useSearchParams();
  const plan = w.view.plan;
  if (!plan) return <NoPlan view={w.view} />;
  const layer = plan.layers.some((l) => l.id === params.get('layer')) ? params.get('layer')! : 'all';
  return (
    <>
      <Header plan={plan} />
      {plan.note && <div className="msg msg-coach"><b>{`Coach, ${dayOf(plan.note.at)}:`}</b> {plan.note.text}</div>}
      {w.error && <p role="alert" className="status status-error">{w.error.message}</p>}
      {plan.currentWeek !== null && <ScheduleCard schedule={plan.schedule} />}
      <Layers plan={plan} />
      <LayerFilter layers={plan.layers} chosen={layer} onChoose={(id) => setParams(id === 'all' ? {} : { layer: id }, { replace: true })} />
      {plan.weeks.map((week) => <WeekCard key={week.number} week={week} current={plan.currentWeek} layer={layer} layers={plan.layers} busy={w.busy} onStatus={w.onStatus} />)}
      <div className="plan-side">
        <ReadinessCard readiness={plan.readiness} />
        <ChangesCard changes={w.view.changes} issues={w.view.changeIssues} busy={w.busy} status={w.status} onUndo={w.onUndo} />
        <RulesCard rules={plan.rules} busy={w.busy} onSave={w.onRules} />
      </div>
    </>
  );
}

function NoPlan({ view }: { view: PlanView }) {
  return (
    <>
      <h1 id="screen-title">Prep plan</h1>
      {view.issue && <p className="notice-warning">{`${view.issue.file}: ${view.issue.field ? `${view.issue.field}: ` : ''}${view.issue.message}`}</p>}
      {!view.library ? <p>Choose a library folder in Settings to keep your plan. <Link to="/settings">Open Settings</Link></p> : (
        <>
          {!view.issue && <p>No plan yet. Tell the coach where you're headed and how much time you have.</p>}
          <Link to="/plan/start" className="button button-primary">Get started</Link>
        </>
      )}
    </>
  );
}

/** Prep plan (wireframe `plan`, contracts/ui.md). */
export function PlanScreen() {
  useDocumentTitle('Prep plan');
  const { state } = useApi(getPlan);
  return (
    <section className="screen" aria-labelledby="screen-title">
      {state.kind === 'loading' && <><h1 id="screen-title">Prep plan</h1><p className="hint">Loading your plan…</p></>}
      {state.kind === 'error' && <><h1 id="screen-title">Prep plan</h1><p role="alert" className="status status-error">{state.error.message}</p></>}
      {state.kind === 'ok' && (state.data.plan ? <Plan initial={state.data} /> : <NoPlan view={state.data} />)}
    </section>
  );
}
