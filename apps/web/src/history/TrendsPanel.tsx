import { ANSWER_TARGET_TEXT, type DeliveryTrend, formatClock, type ItemTrend, type SoloTrend, type StartTrend, type TrendsView, type TypeTrend } from '@interview-prep/shared';
import { type ReactNode, useId } from 'react';
import { Link } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { ReadinessLabel } from '../ui/ReadinessLabel.tsx';
import { getTrends } from './api.ts';
import { minutesText, rateChangeText, scoreChangeText } from './trendText.ts';

/** History's Trends tab (wireframe `history` pane `tr`, specs/022-trends/contracts/ui.md). */

function Card({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="card trend-card" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

function TypeRow({ row }: { row: TypeTrend }) {
  return (
    <li className="trend-row">
      <span className="trend-name">{row.name}</span>
      <span className="trend-bar" aria-hidden="true"><i style={{ width: `${Math.round((row.mean / 5) * 100)}%` }} /></span>
      <b>{row.mean}</b>
      <span className="hint">{`from ${row.sessions} session${row.sessions === 1 ? '' : 's'}`}</span>
      {row.readiness && <ReadinessLabel readiness={row.readiness} />}
    </li>
  );
}

function TypeCard({ types }: { types: readonly TypeTrend[] }) {
  return (
    <Card title="Average score by type, last 30 days">
      {types.length === 0 ? (
        <p className="hint">No graded sessions in the last 30 days. <Link to="/practice">Start a mock interview</Link></p>
      ) : (
        <ul className="trend-list">{types.map((row) => <TypeRow key={row.type} row={row} />)}</ul>
      )}
    </Card>
  );
}

function WeakestCard({ items }: { items: readonly ItemTrend[] }) {
  return (
    <Card title="Weakest rubric items">
      {items.length === 0 ? (
        <p className="hint">Nothing to rank yet: grade a session to see your weakest rubric items.</p>
      ) : (
        <ul className="trend-list">
          {items.map((item) => (
            <li key={item.id} className="trend-item">
              <span className="trend-name">{item.name}</span>
              <b>{item.mean}</b>
              {item.change && <span className="hint">{scoreChangeText(item)}</span>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="card trend-tile">
      <span id={id} className="hint">{label}</span>
      <span className="trend-value">{value}</span>
      {note && <span className="hint">{note}</span>}
    </div>
  );
}

const shown = (n: number | null, unit = '') => (n === null ? '—' : `${n}${unit}`);

/** "down from 8.5 s", "steady", or nothing (026). */
function startChangeText(start: StartTrend): string {
  const text = rateChangeText(start.change, start.previousAverageSeconds);
  return text === '' || text === 'steady' ? text : `${text} s`;
}

function DeliveryTiles({ delivery, start }: { delivery: DeliveryTrend | null; start: StartTrend | null }) {
  const id = useId();
  const startTile = start && <Tile label="Time to start" value={`${start.averageSeconds} s`} note={startChangeText(start)} />;
  return (
    <section aria-labelledby={id} className="trend-delivery">
      <h2 id={id} className="visually-hidden">Delivery</h2>
      {delivery === null && <p className="card hint">Answer out loud in Practice to see your fillers, answer length and pace here. <Link to="/practice">Open Practice</Link></p>}
      {(delivery !== null || startTile) && (
        <div className="trend-tiles">
          {delivery && (
            <>
              <Tile label="Fillers per minute" value={shown(delivery.fillersPerMinute)} note={rateChangeText(delivery.fillersChange, delivery.previousFillersPerMinute)} />
              <Tile label="Average answer length" value={minutesText(delivery.averageSeconds)} note={ANSWER_TARGET_TEXT} />
              <Tile label="Speaking pace" value={shown(delivery.wpm, ' wpm')} note={rateChangeText(delivery.paceChange, delivery.previousWpm)} />
            </>
          )}
          {startTile}
        </div>
      )}
    </section>
  );
}

const percent = (rate: number | null) => (rate === null ? '—' : `${Math.round(rate * 100)}%`);

/** Solo coding (036, FR-043): solved by pattern, first-Submit pass rate, median time, hints per solve; no readiness. */
function SoloCard({ solo }: { solo: SoloTrend }) {
  return (
    <Card title="Solo coding">
      <p className="hint">{solo.solved} of {solo.attempts} attempts solved in the last 30 days · practice only, not mock readiness.</p>
      <dl className="trend-facts">
        <div><dt>First-Submit pass rate</dt><dd>{percent(solo.firstSubmitRate)}</dd></div>
        <div><dt>Median time to solve</dt><dd>{solo.medianSolveMs === null ? '—' : formatClock(solo.medianSolveMs)}</dd></div>
        <div><dt>Hints per solve</dt><dd>{solo.hintsPerSolve === null ? '—' : solo.hintsPerSolve.toFixed(1)}</dd></div>
      </dl>
      {solo.byPattern.length > 0 && (
        <ul className="plain-list" aria-label="Solved by pattern">{solo.byPattern.map((p) => <li key={p.id}>{p.name}: {p.solved} solved</li>)}</ul>
      )}
      <p><Link to="/practice?tab=solve">Solve problems</Link></p>
    </Card>
  );
}

function Trends({ view }: { view: TrendsView }) {
  if (!view.library) return <p className="hint">Choose a library folder in Settings to keep your sessions. <Link to="/settings">Open Settings</Link></p>;
  return (
    <div className="trends">
      <div className="trend-cards">
        <TypeCard types={view.types} />
        <WeakestCard items={view.weakest} />
        {view.solo && view.solo.attempts > 0 && <SoloCard solo={view.solo} />}
      </div>
      <DeliveryTiles delivery={view.delivery} start={view.start} />
    </div>
  );
}

export function TrendsPanel() {
  const { state } = useApi(getTrends, 'trends');
  if (state.kind === 'loading') return <p className="hint">Loading your trends…</p>;
  if (state.kind === 'error') return <p role="alert" className="status status-error">{state.error.message}</p>;
  return <Trends view={state.data} />;
}
