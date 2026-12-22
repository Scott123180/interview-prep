import { PROVIDER_LABELS, type RoleSummary, type Track, WEEKDAY_LABELS, WEEKDAYS } from '@interview-prep/shared';
import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router';
import { shortDate } from './format.ts';
import type { IntakeOptions } from './IntakeScreen.tsx';
import { type IntakeErrors, intakeFieldId, type IntakeValues } from './intakeForm.ts';

export interface StepProps {
  values: IntakeValues;
  errors: IntakeErrors;
  onChange: (patch: Partial<IntakeValues>) => void;
  options: IntakeOptions;
  onNext: () => void;
  onBack?: () => void;
}

const TRACK_NAMES: Record<Track, string> = { em: 'Engineering manager', ic: 'Individual contributor' };
const toggle = <T,>(list: readonly T[], item: T, on: boolean): T[] => (on ? [...list, item] : list.filter((x) => x !== item));
const invalid = (errors: IntakeErrors, name: string) => ({ 'aria-invalid': errors[name] !== undefined });

/** A step: a form labelled by its name with Next and Back (contracts/ui.md). */
function Step({ name, onNext, onBack, children }: { name: string; onNext: () => void; onBack?: (() => void) | undefined; children: ReactNode }) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onNext();
  };
  return (
    <form className="card intake-step" aria-label={name} onSubmit={submit} noValidate>
      {children}
      <div className="actions">
        <button type="submit" className="button button-primary">Next</button>
        {onBack && <button type="button" className="button" onClick={onBack}>Back</button>}
      </div>
    </form>
  );
}

function Checks<T extends string>({ legend, name, items, chosen, errors, onChange }: { legend: string; name: string; items: readonly { id: T; label: ReactNode }[]; chosen: readonly T[]; errors: IntakeErrors; onChange: (next: T[]) => void }) {
  return (
    <fieldset className="checkbox-group" {...invalid(errors, name)}>
      <legend>{legend}</legend>
      <div className="choices">
        {items.map((item, i) => (
          <label key={item.id} className="checkbox">
            <input type="checkbox" id={i === 0 ? intakeFieldId(name) : undefined} checked={chosen.includes(item.id)} onChange={(e) => onChange(toggle(chosen, item.id, e.target.checked))} />
            {item.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function TargetLevel({ track, values, errors, onChange, options }: Omit<StepProps, 'onNext'> & { track: Track }) {
  const def = options.scale.tracks[track];
  const name = `targetLevels.${track}`;
  return (
    <fieldset className="checkbox-group" {...invalid(errors, name)}>
      <legend>{`Target level, ${def.name}`}</legend>
      <div className="choices">
        {def.levels.map((l, i) => (
          <label key={l.id} className="checkbox">
            <input type="radio" name={name} id={i === 0 ? intakeFieldId(name) : undefined} checked={values.targetLevels[track] === l.id} onChange={() => onChange({ targetLevels: { ...values.targetLevels, [track]: l.id } })} />
            {l.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Horizon({ values, errors, onChange }: Pick<StepProps, 'values' | 'errors' | 'onChange'>) {
  return (
    <fieldset className="checkbox-group">
      <legend>How long</legend>
      <label className="checkbox"><input type="radio" name="horizon" checked={values.horizon === 'weeks'} onChange={() => onChange({ horizon: 'weeks' })} />For a number of weeks</label>
      <label className="field-inline">Weeks <input className="input input-narrow" type="number" min={1} max={12} id={intakeFieldId('weeks')} value={values.weeks} disabled={values.horizon !== 'weeks'} onChange={(e) => onChange({ weeks: e.target.value })} {...invalid(errors, 'weeks')} /></label>
      <label className="checkbox"><input type="radio" name="horizon" checked={values.horizon === 'until'} onChange={() => onChange({ horizon: 'until' })} />Until a date</label>
      <label className="field-inline">Until <input className="input input-narrow" type="date" id={intakeFieldId('until')} value={values.until} disabled={values.horizon !== 'until'} onChange={(e) => onChange({ until: e.target.value })} {...invalid(errors, 'until')} /></label>
    </fieldset>
  );
}

const roleLabel = (r: RoleSummary) => `${r.company} · ${r.title}${r.next ? ` · ${r.next.label} ${shortDate(r.next.date)}` : ''}`;

function RolesField({ values, errors, onChange, options }: Omit<StepProps, 'onNext'>) {
  const active = options.roles.filter((r) => !r.archived && r.stage !== 'closed');
  if (active.length === 0) {
    return <p className="hint">No active roles. With no roles you get the foundation plan. <Link to="/roles/new">Add a role</Link></p>;
  }
  return (
    <>
      <Checks legend="Roles you're pursuing (optional)" name="roles" items={active.map((r) => ({ id: r.slug, label: roleLabel(r) }))} chosen={values.roles} errors={errors} onChange={(roles) => onChange({ roles })} />
      <p className="hint">Each role you add gets its own overlay.</p>
    </>
  );
}

/** Step 1: direction, target levels, horizon, roles. */
export function DirectionStep(props: StepProps) {
  const { values, errors, onChange } = props;
  const tracks = (['em', 'ic'] as const).map((id) => ({ id, label: TRACK_NAMES[id] }));
  return (
    <Step name="Direction" onNext={props.onNext}>
      <Checks legend="Where you're headed" name="tracks" items={tracks} chosen={values.tracks} errors={errors} onChange={(next) => onChange({ tracks: (['em', 'ic'] as const).filter((t) => next.includes(t)) })} />
      {values.tracks.map((t) => <TargetLevel key={t} track={t} {...props} />)}
      <Horizon values={values} errors={errors} onChange={onChange} />
      <RolesField {...props} />
    </Step>
  );
}

function aiText(planner: IntakeOptions['intake']['planner']) {
  return `${planner.provider === 'fake' ? 'Fake provider' : PROVIDER_LABELS[planner.provider]} · ${planner.model} · ${planner.effort}`;
}

function AboutFields({ values, errors, onChange, options }: Omit<StepProps, 'onNext'>) {
  const levels = [...options.scale.tracks.em.levels, ...options.scale.tracks.ic.levels];
  return (
    <div className="field-row">
      <div className="field">
        <label htmlFor={intakeFieldId('levelToday')}>Your level today (optional)</label>
        <select className="input select" id={intakeFieldId('levelToday')} value={values.levelToday} onChange={(e) => onChange({ levelToday: e.target.value })}>
          <option value="">Not given</option>
          {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor={intakeFieldId('currentRole')}>Current role</label>
        <input className="input" id={intakeFieldId('currentRole')} value={values.currentRole} onChange={(e) => onChange({ currentRole: e.target.value })} {...invalid(errors, 'currentRole')} />
      </div>
      <div className="field">
        <label htmlFor={intakeFieldId('weeklyHours')}>Hours a week</label>
        <input className="input input-narrow" type="number" step={0.5} min={1} max={40} id={intakeFieldId('weeklyHours')} value={values.weeklyHours} onChange={(e) => onChange({ weeklyHours: e.target.value })} {...invalid(errors, 'weeklyHours')} />
      </div>
    </div>
  );
}

/** Step 2: level, role, time, days, notes, and what is sent. */
export function AboutStep(props: StepProps) {
  const { values, errors, onChange, options } = props;
  return (
    <Step name="About you" onNext={props.onNext} onBack={props.onBack}>
      <AboutFields {...props} />
      <Checks legend="Days you can practice" name="days" items={WEEKDAYS.map((d) => ({ id: d, label: WEEKDAY_LABELS[d] }))} chosen={values.days} errors={errors} onChange={(days) => onChange({ days })} />
      <div className="field">
        <label htmlFor={intakeFieldId('notes')}>Résumé or career notes (optional)</label>
        <textarea className="input textarea" rows={6} id={intakeFieldId('notes')} value={values.notes} onChange={(e) => onChange({ notes: e.target.value })} {...invalid(errors, 'notes')} />
      </div>
      <p className="hint">{`Sent to the planner (${aiText(options.intake.planner)}): these answers, the included roles' details and themes, and your recent scores.`}</p>
    </Step>
  );
}

/** Step 3: a 1-5 starting guess per category. */
export function SelfCheckStep(props: StepProps) {
  const { values, onChange, options } = props;
  const rate = (id: string, n: number | null) => {
    const { [id]: _old, ...rest } = values.selfRatings;
    onChange({ selfRatings: n === null ? rest : { ...rest, [id]: n } });
  };
  return (
    <Step name="Self-check" onNext={props.onNext} onBack={props.onBack}>
      <p className="hint">A starting guess. Graded sessions replace it.</p>
      {options.taxonomy.categories.map((c) => (
        <fieldset key={c.id} className="checkbox-group rating-row">
          <legend>{c.name}</legend>
          <div className="choices">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="checkbox"><input type="radio" name={`rating-${c.id}`} checked={values.selfRatings[c.id] === n} onChange={() => rate(c.id, n)} />{n}</label>
            ))}
            <label className="checkbox"><input type="radio" name={`rating-${c.id}`} checked={values.selfRatings[c.id] === undefined} onChange={() => rate(c.id, null)} />Skip</label>
          </div>
        </fieldset>
      ))}
    </Step>
  );
}
