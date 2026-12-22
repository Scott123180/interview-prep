import { type Rules, RulesInputSchema, WEEKDAY_LABELS, WEEKDAYS, type Weekday } from '@interview-prep/shared';
import { type FormEvent, useState } from 'react';
import type { RequestError } from '../api/request.ts';

const FIXED = ['Nearest hard date gets time first', 'Shared items count once for every role'];

function RulesList({ rules }: { rules: Rules }) {
  return (
    <ul className="plain-list">
      <li>{`Practice days: ${rules.practiceDays.map((d) => WEEKDAY_LABELS[d]).join(', ')}`}</li>
      <li>{`At most ${rules.maxMocksPerWeek} mock${rules.maxMocksPerWeek === 1 ? '' : 's'} a week`}</li>
      <li>{`Foundation keeps at least ${rules.foundationFloor}% of each week`}</li>
      {FIXED.map((f) => <li key={f}>{f}</li>)}
    </ul>
  );
}

function DaysField({ days, onChange }: { days: Weekday[]; onChange: (days: Weekday[]) => void }) {
  return (
    <fieldset className="checkbox-group">
      <legend>Practice days</legend>
      <div className="choices">
        {WEEKDAYS.map((d) => (
          <label key={d} className="checkbox"><input type="checkbox" checked={days.includes(d)} onChange={(e) => onChange(e.target.checked ? [...days, d] : days.filter((x) => x !== d))} />{WEEKDAY_LABELS[d]}</label>
        ))}
      </div>
    </fieldset>
  );
}

function RulesForm({ rules, busy, onSave, onCancel }: { rules: Rules; busy: boolean; onSave: (r: Rules) => Promise<RequestError | null>; onCancel: () => void }) {
  const [days, setDays] = useState<Weekday[]>(rules.practiceDays);
  const [mocks, setMocks] = useState(String(rules.maxMocksPerWeek));
  const [floor, setFloor] = useState(String(rules.foundationFloor));
  const [errors, setErrors] = useState<string[]>([]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = RulesInputSchema.safeParse({ practiceDays: WEEKDAYS.filter((d) => days.includes(d)), maxMocksPerWeek: Number(mocks), foundationFloor: Number(floor) });
    if (!parsed.success) return setErrors([...new Set(parsed.error.issues.map((i) => i.message))]);
    const error = await onSave(parsed.data);
    setErrors(error ? (error.fields?.map((f) => f.message) ?? [error.message]) : []);
  }
  return (
    <form aria-label="Edit rules" onSubmit={(e) => void submit(e)} noValidate>
      {errors.length > 0 && <div role="alert" className="status status-error"><ul>{errors.map((m) => <li key={m}>{m}</li>)}</ul></div>}
      <DaysField days={days} onChange={setDays} />
      <div className="field-row">
        <div className="field"><label htmlFor="rules-mocks">Max mocks a week</label><input id="rules-mocks" className="input input-narrow" type="number" min={1} max={7} value={mocks} onChange={(e) => setMocks(e.target.value)} /></div>
        <div className="field"><label htmlFor="rules-floor">Foundation floor (%)</label><input id="rules-floor" className="input input-narrow" type="number" min={25} max={75} value={floor} onChange={(e) => setFloor(e.target.value)} /></div>
      </div>
      <div className="actions">
        <button type="submit" className="button button-primary" disabled={busy}>Save rules</button>
        <button type="button" className="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

/** Plan rules: the editable set and the fixed ones (FR-028, FR-029). */
export function RulesCard({ rules, busy, onSave }: { rules: Rules; busy: boolean; onSave: (r: Rules) => Promise<RequestError | null> }) {
  const [editing, setEditing] = useState(false);
  const save = async (r: Rules) => {
    const error = await onSave(r);
    if (!error) setEditing(false);
    return error;
  };
  return (
    <section className="card" aria-labelledby="rules-title">
      <h2 id="rules-title">Plan rules</h2>
      {editing ? <RulesForm rules={rules} busy={busy} onSave={save} onCancel={() => setEditing(false)} /> : (
        <>
          <RulesList rules={rules} />
          <button type="button" className="button" onClick={() => setEditing(true)}>Edit rules</button>
        </>
      )}
    </section>
  );
}
