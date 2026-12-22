import { hoursText, type LayerView, type WeekView } from '@interview-prep/shared';
import { Link } from 'react-router';
import { capacityText, weekDates } from './format.ts';
import { PlanItemRow, type SetStatus } from './PlanItemRow.tsx';

function Capacity({ week }: { week: WeekView }) {
  const text = capacityText(week.plannedMinutes, week.availableMinutes);
  const share = Math.min(100, Math.round((week.plannedMinutes / Math.max(week.availableMinutes, 1)) * 100));
  const over = week.plannedMinutes > week.availableMinutes;
  return (
    <div className="capacity">
      <span className={`capacity-bar${over ? ' capacity-over' : ''}`} role="img" aria-label={text}><i style={{ width: `${share}%` }} /></span>
      <span className="hint">{text}</span>
    </div>
  );
}

/** A week: dates, theme, capacity, rule flags and the items of the layer shown (contracts/ui.md). */
/** Week flags; an over-capacity week from this week on links to "Fit to N h" (014, FR-022). */
function Flags({ week, current }: { week: WeekView; current: number | null }) {
  const fit = current !== null && week.number >= current && week.flags.some((f) => f.kind === 'over-capacity');
  const hours = hoursText(week.availableMinutes);
  return (
    <div className="notice-warning">
      {week.flags.map((f) => <p key={f.kind}>{f.message}</p>)}
      {fit && <Link to={`/plan/catch-up?week=${week.number}`} className="button button-small" aria-label={`Fit week ${week.number} to ${hours}`}>{`Fit to ${hours}`}</Link>}
    </div>
  );
}

export function WeekCard({ week, current, layer, layers, busy, onStatus }: { week: WeekView; current: number | null; layer: string; layers: readonly LayerView[]; busy: boolean; onStatus: SetStatus }) {
  const items = layer === 'all' ? week.items : week.items.filter((i) => i.layer === layer || i.also.includes(layer));
  const label = `Week ${week.number}`;
  return (
    <section className={`card plan-week${week.current ? ' plan-week-current' : ''}`} aria-label={label}>
      <header className="plan-week-head">
        <h2>{label}</h2>
        <span className="hint">{weekDates(week)}</span>
        {week.current && <span className="badge">This week</span>}
      </header>
      <p className="plan-week-theme">{week.theme}</p>
      <Capacity week={week} />
      {week.flags.length > 0 && <Flags week={week} current={current} />}
      {items.length === 0 ? <p className="hint">Nothing for this layer this week.</p> : (
        <ul className="plan-items">{items.map((i) => <PlanItemRow key={i.id} item={i} layers={layers} busy={busy} onStatus={onStatus} />)}</ul>
      )}
    </section>
  );
}
