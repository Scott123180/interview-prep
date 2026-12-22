import type { FindingAction, FindingKind, ResearchView } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import { useApi } from '../../api/useApi.ts';
import { actOnFinding, getResearch, startResearch } from './api.ts';
import { BriefSections } from './BriefSections.tsx';
import { ageText, aiText, plural, runningText, summaryText } from './format.ts';
import { actionStatus, SuggestionCards } from './SuggestionCards.tsx';

const POLL_MS = 3_000;

/** Ticks every second while `startedAt` is set; the elapsed milliseconds. */
function useElapsed(startedAt: string | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startedAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);
  return startedAt ? Math.max(0, now - Date.parse(startedAt)) : 0;
}

/** A loaded value that local changes replace until the next load arrives. */
export function useLatest<T>(loaded: T): [T, (next: T) => void] {
  const [local, setLocal] = useState<{ base: T; value: T } | null>(null);
  const value = local && local.base === loaded ? local.value : loaded;
  return [value, (next: T) => setLocal({ base: loaded, value: next })];
}

function Summary({ view, company, running, onRun }: { view: ResearchView; company: string; running: boolean; onRun: () => void }) {
  const brief = view.brief!;
  return (
    <section className="card research-summary" aria-label="Research summary">
      <div className="research-summary-row">
        <p><b>Research</b> <span className="hint">{summaryText(brief)}</span></p>
        <div className="actions">
          <span>{ageText(brief.ageDays)}</span>
          {brief.stale && <span className="tag tag-warning">Stale</span>}
          <button type="button" className="button button-primary" disabled={running} onClick={onRun}>{running ? 'Researching…' : 'Refresh'}</button>
        </div>
      </div>
      <p className="hint">{`By ${aiText(brief.ai)}`}</p>
      {brief.dropped > 0 && <p className="hint">{`${plural(brief.dropped, 'finding')} without a source ${brief.dropped === 1 ? 'was' : 'were'} left out.`}</p>}
      {brief.company !== company && <p className="notice-warning">{`Researched as ${brief.company}.`}</p>}
    </section>
  );
}

function Intro({ view, running, onRun }: { view: ResearchView; running: boolean; onRun: () => void }) {
  return (
    <section className="card" aria-labelledby="research-intro-title">
      <h2 id="research-intro-title">Company research</h2>
      <p>Research builds a brief on {view.company}: products and strategy, engineering culture, values, interview reports and news. Every finding cites its sources. Values, a persona and reported questions come as suggestions you can accept.</p>
      <p className="hint">{`Runs on ${aiText(view.research)}. Takes a few minutes. It only runs when you press the button.`}</p>
      <div className="actions"><button type="button" className="button button-primary" disabled={running} onClick={onRun}>{running ? 'Researching…' : 'Research this company'}</button></div>
    </section>
  );
}

function Loaded({ initial, slug, company, reload }: { initial: ResearchView; slug: string; company: string; reload: () => void }) {
  const [view, setView] = useLatest(initial);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const startedAt = streaming ?? view.running?.startedAt ?? null;
  const elapsed = useElapsed(startedAt);
  const running = startedAt !== null;

  // A run started elsewhere (another tab, before a reload): look again until it ends.
  useEffect(() => {
    if (streaming || !view.running) return;
    const timer = setInterval(reload, POLL_MS);
    return () => clearInterval(timer);
  }, [streaming, view.running, reload]);

  async function run() {
    setError('');
    setStatus('');
    setStreaming(new Date().toISOString());
    const result = await startResearch(slug, (event) => {
      if (event.type === 'started') setStreaming(event.startedAt);
      else setView(event.research);
    });
    setStreaming(null);
    if (!result.ok) setError(result.error.message);
  }

  async function act(kind: FindingKind, action: FindingAction) {
    setBusy(true);
    const result = await actOnFinding(slug, kind, action);
    setBusy(false);
    if (!result.ok) return setStatus(result.error.message);
    setView(result.data);
    setStatus(actionStatus(kind, action));
  }

  const failure = error || view.failure?.message;
  return (
    <div className="research-panel">
      {running && (
        <div className="card">
          <p role="status" aria-live="polite">{runningText(view.company, elapsed)}</p>
          <p className="hint">This usually takes a few minutes. You can leave this page; it keeps going.</p>
        </div>
      )}
      {failure && !running && (
        <div role="alert" className="status status-error">
          <p>{failure}</p>
          <button type="button" className="button" onClick={() => void run()}>Try again</button>
        </div>
      )}
      {view.state === 'invalid' && view.issue && (
        <div role="alert" className="status status-error">
          <p>{`Fix ${view.issue.file} first: ${view.issue.field}: ${view.issue.message}`}</p>
          <button type="button" className="button" disabled={running} onClick={() => void run()}>Refresh</button>
        </div>
      )}
      {view.state === 'none' && <Intro view={view} running={running} onRun={() => void run()} />}
      {view.brief && (
        <>
          <Summary view={view} company={company} running={running} onRun={() => void run()} />
          <BriefSections brief={view.brief} />
          <SuggestionCards brief={view.brief} inUse={view.values} slug={slug} company={company} busy={busy || running} act={(k, a) => void act(k, a)} />
        </>
      )}
      <p role="status" className="status">{status}</p>
      <p className="hint">Sent to the research provider: company, role title, level and the job description text. Nothing personal.</p>
      <p className="hint">{`Saved to ${view.folder}.`}</p>
    </div>
  );
}

/** The role's Research tab (wireframe `role` notes 5 and 6; specs/018-company-research/contracts/ui.md). */
export function ResearchPanel({ slug, company }: { slug: string; company: string }) {
  const { state, reload } = useApi(() => getResearch(slug), slug);
  if (state.kind === 'loading') return <p className="hint">Loading research…</p>;
  if (state.kind === 'error') return <p role="alert" className="status status-error">{state.error.message}</p>;
  return <Loaded initial={state.data} slug={slug} company={company} reload={reload} />;
}
