import type { LayerView, WeekView } from '@interview-prep/shared';
import { capacityText, weekDates } from './format.ts';
import { PlanItemRow, type SetStatus } from './PlanItemRow.tsx';

const FIT_LATER = 'Fitting a week to your time arrives with re-planning later in M4.';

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
export function WeekCard({ week, layer, layers, busy, onStatus }: { week: WeekView; layer: string; layers: readonly LayerView[]; busy: boolean; onStatus: SetStatus }) {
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
      {week.flags.length > 0 && (
        <div className="notice-warning">
          {week.flags.map((f) => <p key={f.kind}>{f.message}</p>)}
          <p className="hint">{FIT_LATER}</p>
        </div>
      )}
      {items.length === 0 ? <p className="hint">Nothing for this layer this week.</p> : (
        <ul className="plan-items">{items.map((i) => <PlanItemRow key={i.id} item={i} layers={layers} busy={busy} onStatus={onStatus} />)}</ul>
      )}
    </section>
  );
}
