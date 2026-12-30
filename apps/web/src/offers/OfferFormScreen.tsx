import { OFFER_STATUS_LABELS, OFFER_STATUSES, type OfferForm, type OfferStatus, type ScaleTrack, type Work, WORK_LABELS, WORK_MODES } from '@interview-prep/shared';
import { type FormEvent, type ReactNode, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { deleteOffer, getOfferForm, saveOffer } from './api.ts';
import { formPrivacyLine } from './format.ts';
import { type EquityKind, FIELD_ORDER, fieldId, formErrors, fromOffer, type OfferFormErrors, type OfferFormValues, serverErrors, startValues, toInput } from './offerForm.ts';

type Patch = (patch: Partial<OfferFormValues>) => void;
interface Props { values: OfferFormValues; errors: OfferFormErrors; onChange: Patch }
type TextName = 'levelName' | 'currency' | 'base' | 'bonusPercent' | 'value' | 'shares' | 'percent' | 'strike' | 'years' | 'cliffMonths' | 'signOn' | 'teamName' | 'teamSize' | 'decideBy';

const described = (name: string, errors: OfferFormErrors) => ({ id: fieldId(name), 'aria-invalid': errors[name] !== undefined, 'aria-describedby': errors[name] ? `${fieldId(name)}-error` : undefined });

function Field({ name, label, errors, children }: { name: string; label: string; errors: OfferFormErrors; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={fieldId(name)}>{label}</label>
      {children}
      {errors[name] && <p id={`${fieldId(name)}-error`} className="field-error">{errors[name]}</p>}
    </div>
  );
}

function TextField({ name, label, type = 'text', values, errors, onChange }: Props & { name: TextName; label: string; type?: string }) {
  return (
    <Field name={name} label={label} errors={errors}>
      <input className="input" type={type} inputMode={type === 'text' && name !== 'levelName' && name !== 'currency' && name !== 'teamName' ? 'decimal' : undefined} value={values[name]} onChange={(e) => onChange({ [name]: e.target.value })} {...described(name, errors)} />
    </Field>
  );
}

function LevelFields({ track, ...props }: Props & { track: ScaleTrack }) {
  return (
    <div className="field-row">
      <TextField name="levelName" label="Their level name" {...props} />
      <Field name="level" label="Level on your scale" errors={props.errors}>
        <select className="input select" value={props.values.level} onChange={(e) => props.onChange({ level: e.target.value })} {...described('level', props.errors)}>
          <option value="">Not set</option>
          {track.levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </Field>
    </div>
  );
}

function CashFields(props: Props) {
  return (
    <div className="field-row">
      <TextField name="currency" label="Currency" {...props} />
      <TextField name="base" label="Base" {...props} />
      <TextField name="bonusPercent" label="Bonus target (%)" {...props} />
      <TextField name="signOn" label="Sign-on" {...props} />
    </div>
  );
}

const EQUITY_KINDS: readonly { id: EquityKind; label: string }[] = [{ id: 'none', label: 'None' }, { id: 'rsu', label: 'RSUs' }, { id: 'options', label: 'Options' }];

function EquityFields(props: Props) {
  const kind = props.values.equityKind;
  return (
    <fieldset className="field">
      <legend>Equity</legend>
      <div className="choices">
        {EQUITY_KINDS.map((k) => <label key={k.id} className="checkbox"><input type="radio" name="equity" checked={kind === k.id} onChange={() => props.onChange({ equityKind: k.id })} /> {k.label}</label>)}
      </div>
      {kind === 'rsu' && <div className="field-row"><TextField name="value" label="Grant value" {...props} /><TextField name="years" label="Vesting years" {...props} /><TextField name="cliffMonths" label="Cliff (months)" {...props} /></div>}
      {kind === 'options' && (
        <div className="field-row">
          <TextField name="shares" label="Shares" {...props} /><TextField name="percent" label="Percent of company" {...props} /><TextField name="strike" label="Strike price" {...props} />
          <TextField name="years" label="Vesting years" {...props} /><TextField name="cliffMonths" label="Cliff (months)" {...props} />
        </div>
      )}
    </fieldset>
  );
}

function TeamFields(props: Props) {
  const { values, onChange } = props;
  return (
    <div className="field-row">
      <TextField name="teamName" label="Team name" {...props} />
      <TextField name="teamSize" label="Team size" {...props} />
      <label className="checkbox offer-team-match"><input type="checkbox" checked={values.teamMatch} onChange={(e) => onChange({ teamMatch: e.target.checked })} /> Team match still to come</label>
    </div>
  );
}

function DecisionFields(props: Props) {
  const { values, errors, onChange } = props;
  return (
    <>
      <div className="field-row">
        <Field name="work" label="Where you work" errors={errors}>
          <select className="input select" value={values.work} onChange={(e) => onChange({ work: e.target.value as '' | Work })} {...described('work', errors)}>
            <option value="">Not set</option>
            {WORK_MODES.map((w) => <option key={w} value={w}>{WORK_LABELS[w]}</option>)}
          </select>
        </Field>
        <TextField name="decideBy" label="Decide by" type="date" {...props} />
        <Field name="status" label="Status" errors={errors}>
          <select className="input select" value={values.status} onChange={(e) => onChange({ status: e.target.value as OfferStatus })} {...described('status', errors)}>
            {OFFER_STATUSES.map((s) => <option key={s} value={s}>{OFFER_STATUS_LABELS[s]}</option>)}
          </select>
        </Field>
      </div>
      <Field name="notes" label="Notes" errors={errors}>
        <textarea className="input textarea" rows={3} value={values.notes} onChange={(e) => onChange({ notes: e.target.value })} {...described('notes', errors)} />
      </Field>
    </>
  );
}

function useOfferForm(data: OfferForm) {
  const navigate = useNavigate();
  const [values, setValues] = useState(data.offer ? fromOffer(data.offer) : startValues(data.role));
  const [errors, setErrors] = useState<OfferFormErrors>({});
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const company = data.role.company;
  function fail(next: OfferFormErrors, message: string) {
    setErrors(next);
    setStatus(message);
    const first = FIELD_ORDER.find((f) => next[f]) ?? Object.keys(next)[0];
    if (first) document.getElementById(fieldId(first))?.focus();
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const local = formErrors(values);
    if (Object.keys(local).length > 0) return fail(local, 'Fix the highlighted fields; nothing was saved.');
    setBusy(true);
    const result = await saveOffer(data.role.slug, toInput(values));
    setBusy(false);
    if (result.ok) return navigate('/offers', { state: { status: `Saved the ${company} offer.` } });
    fail(serverErrors(result.error.fields ?? []), result.error.message);
  }
  async function remove() {
    if (!window.confirm(`Delete the ${company} offer? Its file is removed from your library.`)) return;
    const result = await deleteOffer(data.role.slug);
    if (result.ok) return navigate('/offers', { state: { status: `Deleted the ${company} offer.` } });
    setStatus(result.error.message);
  }
  return { values, errors, status, busy, submit, remove, onChange: (patch: Partial<OfferFormValues>) => setValues((v) => ({ ...v, ...patch })) };
}

function OfferFormBody({ data }: { data: OfferForm }) {
  const { values, errors, status, busy, submit, remove, onChange } = useOfferForm(data);
  const props = { values, errors, onChange };
  return (
    <form className="offer-form" onSubmit={(e) => void submit(e)} noValidate>
      <LevelFields track={data.track} {...props} />
      <CashFields {...props} />
      <EquityFields {...props} />
      <TeamFields {...props} />
      <DecisionFields {...props} />
      <div className="actions">
        <button type="submit" className="button-primary" disabled={busy}>Save offer</button>
        <Link to="/offers" className="button-ghost">Cancel</Link>
        {data.offer && <button type="button" className="button-ghost" disabled={busy} onClick={() => void remove()}>Delete offer</button>}
      </div>
      {status && <p role="alert" className="status status-error">{status}</p>}
      <p className="hint">{formPrivacyLine(data.coach)}</p>
    </form>
  );
}

/** Add or edit a role's offer (`/offers/:role/edit`, contracts/ui.md). */
export function OfferFormScreen() {
  const role = useParams().role ?? '';
  const { state } = useApi(() => getOfferForm(role), role);
  const title = state.kind === 'ok' ? `Offer: ${state.data.role.company} · ${state.data.role.title}` : 'Offer';
  useDocumentTitle(title);
  return (
    <section className="screen" aria-labelledby="screen-title">
      <Link to="/offers" className="back-link">← Offers</Link>
      <h1 id="screen-title">{title}</h1>
      {state.kind === 'loading' && <p className="hint">Loading the offer…</p>}
      {state.kind === 'error' && <p role="alert" className="status status-error">{state.error.message}</p>}
      {state.kind === 'ok' && <OfferFormBody data={state.data} />}
    </section>
  );
}
