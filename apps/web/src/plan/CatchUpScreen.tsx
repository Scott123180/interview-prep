import { type CatchUpView, hoursText, type ReplanInput, type ReplanOption, type ReplanPreview } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { RequestError } from '../api/request.ts';
import { useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { applyReplan, getCatchUp, previewReplan } from './api.ts';
import { AddTimeInputs, NarrowSelect, OptionCards, RebuildPanel } from './OptionCards.tsx';
import { PlanDiff } from './PlanDiff.tsx';

/** Re-plan (wireframe `catch-up`, specs/014-replan/contracts/ui.md). Nothing changes until Apply. */

type Previews = Partial<Record<ReplanOption, ReplanPreview>>;

const weekParam = (raw: string | null) => (raw !== null && /^\d+$/.test(raw) ? Number(raw) : null);

function titleOf(view: CatchUpView): string {
  if (view.week !== null) {
    const available = view.options[0]?.preview?.weeks.find((w) => w.number === view.week)?.availableBefore;
    return available === undefined ? `Fit week ${view.week}` : `Fit week ${view.week} to ${hoursText(available)}`;
  }
  return !view.schedule || view.schedule.state === 'on-track' ? "You're on track." : "You're a bit behind. Let's re-plan.";
}

function initialPreviews(view: CatchUpView): Previews {
  const previews: Previews = Object.fromEntries(view.options.flatMap((o) => (o.preview ? [[o.id, o.preview]] : [])));
  return view.rebuild.proposal ? { ...previews, rebuild: view.rebuild.proposal } : previews;
}

/** The planner call of a rebuild: busy and failed states; `onReady` takes its preview. */
function useAsk(onReady: (preview: ReplanPreview) => void, setError: (error: RequestError | null) => void) {
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  async function ask() {
    setAsking(true);
    const result = await previewReplan({ option: 'rebuild' });
    setAsking(false);
    setFailed(!result.ok);
    setError(result.ok ? null : result.error);
    if (result.ok) onReady(result.data);
  }
  return { asking, failed, ask };
}

/** Previews by option, the selection, and the preview, rebuild and Apply requests. */
function useReplan(view: CatchUpView) {
  const navigate = useNavigate();
  const [previews, setPreviews] = useState<Previews>(() => initialPreviews(view));
  const [selected, setSelected] = useState<ReplanOption>(view.options.find((o) => o.available)?.id ?? 'trim');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<RequestError | null>(null);
  const rebuild = useAsk((p) => { setPreviews((all) => ({ ...all, rebuild: p })); setSelected('rebuild'); }, setError);
  async function preview(input: ReplanInput, keepError = false) {
    setBusy(true);
    const result = await previewReplan(input);
    setBusy(false);
    if (!keepError || !result.ok) setError(result.ok ? null : result.error);
    if (result.ok) setPreviews((p) => ({ ...p, [input.option]: result.data }));
  }
  async function apply(p: ReplanPreview) {
    setBusy(true);
    const result = await applyReplan({ ...p.input, basis: p.basis });
    setBusy(false);
    if (result.ok) return void navigate('/plan', { state: { status: `Applied: ${p.summary}` } });
    setError(result.error);
    if (result.error.code === 'stale' && p.option !== 'rebuild') await preview(p.input, true);
  }
  return { previews, selected, setSelected, busy, error, preview, apply, ...rebuild };
}

type Replan = ReturnType<typeof useReplan>;

function OptionInputs({ view, r }: { view: CatchUpView; r: Replan }) {
  const input = r.previews[r.selected]?.input;
  if (r.selected === 'add-time') return <AddTimeInputs input={input ?? { option: 'add-time' }} weeksLeft={view.weeksLeft} busy={r.busy} onPreview={(i) => void r.preview(i)} />;
  if (r.selected === 'narrow') return <NarrowSelect roles={view.roles} role={input?.role} busy={r.busy} onPreview={(i) => void r.preview(i)} />;
  return null;
}

function Rebuild({ view, r }: { view: CatchUpView; r: Replan }) {
  const weeks = view.options[0]?.preview?.weeks ?? [];
  if (view.week !== null || weeks.length === 0) return null;
  return (
    <RebuildPanel
      planner={view.rebuild.planner} weeks={{ from: weeks[0]!.number, to: weeks.at(-1)!.number }} ready={r.previews.rebuild !== undefined}
      selected={r.selected === 'rebuild'} asking={r.asking} failed={r.failed} onAsk={() => void r.ask()} onShow={() => r.setSelected('rebuild')}
    />
  );
}

function Options({ view }: { view: CatchUpView }) {
  const r = useReplan(view);
  const shown = r.previews[r.selected];
  return (
    <>
      <OptionCards options={view.options} previews={r.previews} selected={r.selected} onSelect={r.setSelected} />
      <OptionInputs view={view} r={r} />
      <Rebuild view={view} r={r} />
      {r.error && <p role="alert" className="status status-error">{r.error.message}</p>}
      {shown && <PlanDiff preview={shown} />}
      <div className="actions">
        <button type="button" className="button-primary" disabled={!shown || r.busy || r.asking} onClick={() => shown && void r.apply(shown)}>Apply</button>
        <Link to="/coach?mode=check-in&from=catch-up">Talk it through</Link>
        <span className="hint">Undo any time from What changed.</span>
      </div>
    </>
  );
}

function Missing({ view }: { view: CatchUpView }) {
  if (!view.library) return <p>Choose a library folder in Settings to keep your plan. <Link to="/settings">Open Settings</Link></p>;
  if (!view.hasPlan) return <p>No plan yet. <Link to="/plan/start">Get started</Link></p>;
  return <p>Your plan has ended. <Link to="/plan/start">Revise plan</Link></p>;
}

function CatchUp({ view }: { view: CatchUpView }) {
  const missing = !view.hasPlan || view.ended;
  return (
    <>
      <h1 id="screen-title">{missing ? 'Re-plan' : titleOf(view)}</h1>
      {!missing && view.schedule && view.schedule.reasons.length > 0 && <p className="sub">{view.schedule.reasons.join(' ')}</p>}
      {missing ? <Missing view={view} /> : <Options view={view} />}
    </>
  );
}

export function CatchUpScreen() {
  useDocumentTitle('Re-plan');
  const [params] = useSearchParams();
  const week = weekParam(params.get('week'));
  const { state } = useApi(() => getCatchUp(week), String(week));
  return (
    <section className="screen replan" aria-labelledby="screen-title">
      <Link to="/plan" className="back-link">← Prep plan</Link>
      {state.kind === 'loading' && <><h1 id="screen-title">Re-plan</h1><p className="hint">Loading the options…</p></>}
      {state.kind === 'error' && <><h1 id="screen-title">Re-plan</h1><p role="alert" className="status status-error">{state.error.message}</p></>}
      {state.kind === 'ok' && <CatchUp key={String(week)} view={state.data} />}
    </section>
  );
}
