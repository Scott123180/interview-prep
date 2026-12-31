import {
  filterProblems, formatClock, LANGUAGE_NAMES, LANGUAGES, nextProblem, patternProgress, SOLO_STATUS_LABELS, SOLO_STATUSES,
  type SoloFilters, type SoloProblemRow, type SoloProblemsView, type SoloTimer,
} from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { useRuntimes } from '../coding/index.ts';
import { getProblems } from './api.ts';
import { readPrefs, type SoloPrefs, soloFilters, writePrefs } from './prefs.ts';

const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
const TIMER_LABELS: Record<SoloTimer, string> = { off: 'Off', stopwatch: 'Stopwatch', countdown: 'Countdown by difficulty' };
const day = (iso: string) => new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric' });
const toggle = <T,>(list: readonly T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A row of toggle chips (several at once). */
function Chips<T extends string>({ label, items, chosen, name, onToggle }: { label: string; items: readonly T[]; chosen: readonly T[]; name: (item: T) => string; onToggle: (item: T) => void }) {
  return (
    <div className="solo-filter" role="group" aria-label={label}>
      <span className="solo-filter-label" aria-hidden="true">{label}</span>
      <div className="solo-chips">
        {items.map((item) => <button key={item} type="button" className={chosen.includes(item) ? 'ws-chip ws-chip-on' : 'ws-chip'} aria-pressed={chosen.includes(item)} onClick={() => onToggle(item)}>{name(item)}</button>)}
      </div>
    </div>
  );
}

function ProblemTable({ rows }: { rows: readonly SoloProblemRow[] }) {
  return (
    <div className="solo-table-wrap">
      <table className="question-table solo-table" aria-label="Problems">
        <thead><tr><th scope="col">Status</th><th scope="col">Problem</th><th scope="col">Pattern</th><th scope="col">Difficulty</th><th scope="col">Last attempt</th><th scope="col">Best</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td><span className={r.status === 'solved' ? 'status-success' : r.status === 'attempted' ? 'solo-attempted' : 'hint'}>{SOLO_STATUS_LABELS[r.status]}</span></td>
              <td><Link to={`/solo/${encodeURIComponent(r.id)}`}>{r.title}</Link></td>
              <td>{r.pattern.name}</td>
              <td>{r.difficulty ?? '—'}</td>
              <td>{r.last ? `${day(r.last.startedAt)} · ${LANGUAGE_NAMES[r.last.language]}` : '—'}</td>
              <td>{r.best ? `${formatClock(r.best.ms)} · ${r.best.hints} ${r.best.hints === 1 ? 'hint' : 'hints'}` : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Progress({ view }: { view: SoloProblemsView }) {
  const bars = patternProgress(view.problems, view.patterns).sort((a, b) => a.solved / a.total - b.solved / b.total);
  const solved = view.problems.filter((p) => p.status === 'solved').length;
  return (
    <aside className="card solo-progress" aria-labelledby="pattern-progress-title">
      <h2 id="pattern-progress-title">Progress by pattern</h2>
      <ul className="plain-list solo-bars">
        {bars.map((b) => (
          <li key={b.id}><span>{b.name}</span><meter min={0} max={b.total} value={b.solved} aria-label={`${b.name}: ${b.solved} of ${b.total} solved`} /><span>{b.solved}/{b.total}</span></li>
        ))}
      </ul>
      <p className="hint">{solved} of {view.problems.length} solved · weakest first. Start next problem picks from your weakest pattern in the filter.</p>
    </aside>
  );
}

/** Search, Solve in, Timer and Start next problem (wireframe setup note 11). */
function Toolbar({ filters, setFilters, prefs, setPrefs, onNext, nextLabel }: { filters: SoloFilters; setFilters: (f: SoloFilters) => void; prefs: SoloPrefs; setPrefs: (p: SoloPrefs) => void; onNext: (() => void) | null; nextLabel: string }) {
  const runtimes = useRuntimes();
  return (
    <div className="solo-toolbar">
      <input type="search" className="input" aria-label="Search problems" placeholder="Search problems" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
      <label className="solo-inline">Solve in{' '}
        <select className="input" value={prefs.language} onChange={(e) => setPrefs({ ...prefs, language: e.target.value as SoloPrefs['language'] })}>
          {LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_NAMES[l]}{runtimes && !runtimes.languages[l].available ? ' (not set up)' : ''}</option>)}
        </select>
      </label>
      <label className="solo-inline">Timer{' '}
        <select className="input" value={prefs.timer} onChange={(e) => setPrefs({ ...prefs, timer: e.target.value as SoloTimer })}>
          {(Object.keys(TIMER_LABELS) as SoloTimer[]).map((t) => <option key={t} value={t}>{TIMER_LABELS[t]}</option>)}
        </select>
      </label>
      <button type="button" className="button-primary" disabled={!onNext} onClick={() => onNext?.()}>{nextLabel}</button>
    </div>
  );
}

function useFilters() {
  const [params] = useSearchParams();
  const pattern = params.get('pattern');
  const [filters, setState] = useState<SoloFilters>(() => (pattern ? { ...soloFilters.get(), patterns: [pattern] } : soloFilters.get()));
  const setFilters = (next: SoloFilters) => {
    soloFilters.set(next);
    setState(next);
  };
  return { filters, setFilters };
}

function Lists({ view }: { view: SoloProblemsView }) {
  const navigate = useNavigate();
  const { filters, setFilters } = useFilters();
  const [prefs, setPrefsState] = useState(readPrefs);
  const setPrefs = (p: SoloPrefs) => { writePrefs(p); setPrefsState(p); };
  const rows = filterProblems(view.problems, filters, view.level?.id ?? null);
  const next = nextProblem(rows, view.patterns.map((p) => p.id));
  const clear = () => setFilters({ ...soloFilters.get(), patterns: [], difficulties: [], statuses: [...SOLO_STATUSES], q: '' });
  const counts = (id: string) => view.problems.filter((p) => p.pattern.id === id).length;
  return (
    <div className="solo-layout">
      <div className="solo-main">
        <Toolbar filters={filters} setFilters={setFilters} prefs={prefs} setPrefs={setPrefs} onNext={next ? () => navigate(`/solo/${encodeURIComponent(next.id)}`) : null} nextLabel="Start next problem" />
        <Chips label="Pattern" items={view.patterns.map((p) => p.id)} chosen={filters.patterns} name={(id) => `${view.patterns.find((p) => p.id === id)?.name ?? id} ${counts(id)}`} onToggle={(id) => setFilters({ ...filters, patterns: toggle(filters.patterns, id) })} />
        <div className="solo-filter-row">
          <Chips label="Difficulty" items={DIFFICULTIES} chosen={filters.difficulties as (typeof DIFFICULTIES)[number][]} name={capital} onToggle={(d) => setFilters({ ...filters, difficulties: toggle(filters.difficulties, d) })} />
          <Chips label="Status" items={SOLO_STATUSES} chosen={filters.statuses} name={(s) => SOLO_STATUS_LABELS[s]} onToggle={(s) => setFilters({ ...filters, statuses: toggle(filters.statuses, s) })} />
          {view.level && <label className="checkbox"><input type="checkbox" checked={filters.onlyMyLevel} onChange={(e) => setFilters({ ...filters, onlyMyLevel: e.target.checked })} /> Only my level ({view.level.name})</label>}
        </div>
        {rows.length === 0 ? <p className="status">No problems match these filters.</p> : <ProblemTable rows={rows} />}
        {rows.length > 0 && !next && <p className="status">All solved here. Try Hard, or another pattern.</p>}
        <p className="hint">{rows.length} of {view.problems.length} match · <button type="button" className="link-button" onClick={clear}>Clear filters</button></p>
      </div>
      <Progress view={view} />
    </div>
  );
}

/** Practice › Solve problems: the solo coding mode's home (wireframe `setup` notes 8 to 11, FR-020 to FR-025). */
export function SolveProblems() {
  const loaded = useApi(getProblems);
  if (loaded.state.kind === 'error') return <p role="alert" className="status status-error">{loaded.state.error.message}</p>;
  if (loaded.state.kind === 'loading') return <p className="hint">Loading the problems…</p>;
  const view = loaded.state.data;
  return (
    <div className="solo-home">
      <p className="hint">Solve coding problems on your own: no interviewer, no phases, no grade. Every attempt is saved to History.</p>
      {!view.library && <p className="notice-warning">Choose a library folder in <Link to="/settings">Settings</Link> to save your attempts.</p>}
      {view.problems.length === 0 ? <p className="status">No coding problems with tests yet. Coding questions with a runnable block show here.</p> : <Lists view={view} />}
    </div>
  );
}
