import { type AiUsedInfo, type OptionView, REPLAN_LIMITS, type ReplanInput, type ReplanOption, type ReplanPreview } from '@interview-prep/shared';
import { type FormEvent, useState } from 'react';
import { aiText } from './format.ts';

/** The re-plan options as radio cards, the selected option's inputs and the rebuild panel (contracts/ui.md Re-plan). */

export function OptionCards({ options, previews, selected, onSelect }: { options: readonly OptionView[]; previews: Partial<Record<ReplanOption, ReplanPreview>>; selected: ReplanOption; onSelect: (id: ReplanOption) => void }) {
  return (
    <div role="radiogroup" aria-label="Ways forward" className="choices-wide replan-options">
      {options.map((o) => (
        <label key={o.id} className={`choice replan-option${o.available ? '' : ' choice-unavailable'}`}>
          <input type="radio" name="replan-option" value={o.id} checked={selected === o.id} disabled={!o.available} onChange={() => onSelect(o.id)} />
          {o.recommended && <span className="tag">coach recommends</span>}
          <span className="choice-label">{o.label}</span>
          <span className="choice-hint">{o.available ? (previews[o.id]?.summary ?? o.summary) : o.note}</span>
        </label>
      ))}
    </div>
  );
}

/** Add time: the most extra hours a week and for how many weeks; the preview updates on submit. */
export function AddTimeInputs({ input, weeksLeft, busy, onPreview }: { input: ReplanInput; weeksLeft: number; busy: boolean; onPreview: (input: ReplanInput) => void }) {
  const [hours, setHours] = useState(String(input.extraHours ?? REPLAN_LIMITS.defaultExtraHours));
  const [weeks, setWeeks] = useState(String(input.weeks ?? REPLAN_LIMITS.defaultExtraWeeks));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onPreview({ option: 'add-time', extraHours: Number(hours), weeks: Number(weeks) });
  };
  return (
    <form className="replan-inputs" onSubmit={submit}>
      <label className="field">
        <span>At most extra hours a week</span>
        <input type="number" className="input" min={REPLAN_LIMITS.minExtraHours} max={REPLAN_LIMITS.maxExtraHours} step={0.5} value={hours} onChange={(e) => setHours(e.target.value)} />
      </label>
      <label className="field">
        <span>For how many weeks</span>
        <input type="number" className="input" min={1} max={weeksLeft} step={1} value={weeks} onChange={(e) => setWeeks(e.target.value)} />
      </label>
      <button type="submit" className="button" disabled={busy}>Update preview</button>
    </form>
  );
}

/** Narrow focus: the role to set aside; the preview updates on change. */
export function NarrowSelect({ roles, role, busy, onPreview }: { roles: readonly { id: string; name: string }[]; role: string | undefined; busy: boolean; onPreview: (input: ReplanInput) => void }) {
  return (
    <label className="field replan-inputs">
      <span>Role to set aside</span>
      <select className="input" value={role ?? ''} disabled={busy} onChange={(e) => onPreview({ option: 'narrow', role: e.target.value })}>
        {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
    </label>
  );
}

interface RebuildProps {
  planner: AiUsedInfo;
  weeks: { from: number; to: number };
  ready: boolean;
  selected: boolean;
  asking: boolean;
  failed: boolean;
  onAsk: () => void;
  onShow: () => void;
}

/** Rebuild through the planner: secondary, one call on request (FR-016). */
export function RebuildPanel({ planner, weeks, ready, selected, asking, failed, onAsk, onShow }: RebuildProps) {
  const range = weeks.from === weeks.to ? `week ${weeks.from}` : `weeks ${weeks.from}–${weeks.to}`;
  return (
    <section className="card replan-rebuild" aria-label="Rebuild the remaining weeks" aria-busy={asking}>
      <h2>Rebuild the remaining weeks</h2>
      <p className="hint">{`The planner (${aiText(planner)}) rebuilds ${range} from your progress. Sent: the plan's remaining weeks, what you have done and missed, your scores and the included roles' details.`}</p>
      {asking && <p className="status">The planner is rebuilding your weeks… this can take a few minutes.</p>}
      <div className="actions">
        <button type="button" className="button" disabled={asking} onClick={onAsk}>{failed ? 'Try again' : 'Ask the planner'}</button>
        {ready && <button type="button" className="button" aria-pressed={selected} disabled={asking} onClick={onShow}>Show the rebuilt plan</button>}
      </div>
    </section>
  );
}
