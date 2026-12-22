import { type RoleDetail, type Stage, STAGE_LABELS, STAGES } from '@interview-prep/shared';
import { type FormEvent, type ReactNode, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { Result } from '../api/request.ts';
import { useApi } from '../api/useApi.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { createRole, getRole, updateRole } from './api.ts';
import { clientErrors, emptyValues, fieldId, firstInvalid, fromRole, type RoleFormErrors, type RoleFormValues, serverErrors, toInput, withoutBlankRows } from './roleForm.ts';
import { RowsField } from './RowsField.tsx';

type Patch = (patch: Partial<RoleFormValues>) => void;
const rolePath = (slug: string) => `/roles/${encodeURIComponent(slug)}`;

function described(name: string, errors: RoleFormErrors) {
  return { id: fieldId(name), 'aria-invalid': errors[name] !== undefined, 'aria-describedby': errors[name] ? `${fieldId(name)}-error` : undefined };
}

function Field({ name, label, errors, children }: { name: string; label: string; errors: RoleFormErrors; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={fieldId(name)}>{label}</label>
      {children}
      {errors[name] && <p id={`${fieldId(name)}-error`} className="field-error">{errors[name]}</p>}
    </div>
  );
}

function TextField({ name, label, values, errors, onChange, type = 'text' }: { name: 'company' | 'title' | 'levelName' | 'applied' | 'nextDate' | 'nextLabel' | 'lesson'; label: string; values: RoleFormValues; errors: RoleFormErrors; onChange: Patch; type?: string }) {
  return (
    <Field name={name} label={label} errors={errors}>
      <input className="input" type={type} value={values[name]} onChange={(e) => onChange({ [name]: e.target.value })} {...described(name, errors)} />
    </Field>
  );
}

function TrackField({ values, errors, onChange }: { values: RoleFormValues; errors: RoleFormErrors; onChange: Patch }) {
  return (
    <fieldset className="field" aria-invalid={errors.track !== undefined} aria-describedby={errors.track ? `${fieldId('track')}-error` : undefined}>
      <legend>Track</legend>
      <div className="choices">
        {(['em', 'ic'] as const).map((t, i) => (
          <label key={t} className="checkbox">
            <input type="radio" name="track" id={i === 0 ? fieldId('track') : undefined} checked={values.track === t} onChange={() => onChange({ track: t })} />
            {t.toUpperCase()}
          </label>
        ))}
      </div>
      {errors.track && <p id={`${fieldId('track')}-error`} className="field-error">{errors.track}</p>}
    </fieldset>
  );
}

function BasicFields({ values, errors, onChange }: { values: RoleFormValues; errors: RoleFormErrors; onChange: Patch }) {
  const props = { values, errors, onChange };
  return (
    <>
      <div className="field-row"><TextField name="company" label="Company" {...props} /><TextField name="title" label="Title" {...props} /></div>
      <div className="field-row">
        <TrackField {...props} />
        <TextField name="levelName" label="Their level name" {...props} />
        <Field name="stage" label="Stage" errors={errors}>
          <select className="input select" value={values.stage} onChange={(e) => onChange({ stage: e.target.value as Stage })} {...described('stage', errors)}>
            {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
          </select>
        </Field>
      </div>
      <div className="field-row">
        <TextField name="applied" label="Applied on" type="date" {...props} />
        <TextField name="nextDate" label="Next date" type="date" {...props} />
        <TextField name="nextLabel" label="What happens then" {...props} />
      </div>
    </>
  );
}

function ListFields({ values, errors, onChange }: { values: RoleFormValues; errors: RoleFormErrors; onChange: Patch }) {
  return (
    <>
      <RowsField legend="Interview process" noun="Round" addLabel="Add round" path="rounds" rows={values.rounds} errors={errors} onChange={(rounds) => onChange({ rounds })}
        empty={{ name: '', date: '', done: false }} columns={[{ key: 'name', label: 'Name', type: 'text' }, { key: 'date', label: 'Date', type: 'date' }, { key: 'done', label: 'Done', type: 'checkbox' }]} />
      <RowsField legend="People" noun="Person" addLabel="Add person" path="contacts" rows={values.contacts} errors={errors} onChange={(contacts) => onChange({ contacts })}
        empty={{ name: '', relation: '', email: '' }} columns={[{ key: 'name', label: 'Name', type: 'text' }, { key: 'relation', label: 'Relation', type: 'text' }, { key: 'email', label: 'Email', type: 'email' }]} />
      <RowsField legend="Links" noun="Link" addLabel="Add link" path="links" rows={values.links} errors={errors} onChange={(links) => onChange({ links })}
        empty={{ label: '', url: '' }} columns={[{ key: 'label', label: 'Label', type: 'text' }, { key: 'url', label: 'Address', type: 'url' }]} />
    </>
  );
}

function LongFields({ values, errors, onChange }: { values: RoleFormValues; errors: RoleFormErrors; onChange: Patch }) {
  return (
    <>
      <Field name="jobDescription" label="Job description" errors={errors}>
        <textarea className="input textarea" rows={8} value={values.jobDescription} onChange={(e) => onChange({ jobDescription: e.target.value })} {...described('jobDescription', errors)} />
      </Field>
      <Field name="notes" label="Notes" errors={errors}>
        <textarea className="input textarea" rows={3} value={values.notes} onChange={(e) => onChange({ notes: e.target.value })} {...described('notes', errors)} />
      </Field>
      <TextField name="lesson" label="Lesson (one line, for closed roles)" values={values} errors={errors} onChange={onChange} />
    </>
  );
}

/** The form and its submit flow: client checks, save, field errors or open the role (contracts/ui.md). */
function RoleForm({ initial, cancelTo, save }: { initial: RoleFormValues; cancelTo: string; save: (v: RoleFormValues) => Promise<Result<RoleDetail>> }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<RoleFormErrors>({});
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  function fail(next: RoleFormErrors, message: string) {
    setErrors(next);
    setStatus(message);
    const first = firstInvalid(next);
    if (first) document.getElementById(fieldId(first))?.focus();
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const local = clientErrors(values);
    if (Object.keys(local).length > 0) return fail(local, 'Fix the highlighted fields; nothing was saved.');
    // Blank rows are not sent; drop them here too so server errors point at the rows on screen.
    const sent = withoutBlankRows(values);
    setValues(sent);
    setBusy(true);
    const result = await save(sent);
    setBusy(false);
    if (result.ok) return navigate(rolePath(result.data.role.slug), { state: { status: `Saved ${result.data.role.company}.` } });
    fail(serverErrors(result.error.fields ?? []), result.error.message);
  }
  const props = { values, errors, onChange: (patch: Partial<RoleFormValues>) => setValues((v) => ({ ...v, ...patch })) };
  return (
    <form className="role-form" onSubmit={(e) => void submit(e)} noValidate>
      <BasicFields {...props} />
      <ListFields {...props} />
      <LongFields {...props} />
      <div className="actions">
        <button type="submit" className="button-primary" disabled={busy}>Save role</button>
        <Link to={cancelTo} className="button-ghost">Cancel</Link>
      </div>
      <p role="status" className={Object.keys(errors).length > 0 ? 'status status-error' : 'status'}>{status}</p>
    </form>
  );
}

function EditRole({ slug }: { slug: string }) {
  const { state } = useApi(() => getRole(slug), slug);
  if (state.kind === 'loading') return <p className="hint">Loading the role…</p>;
  if (state.kind === 'error') return <p className="status status-error">{state.error.message}</p>;
  return <RoleForm initial={fromRole(state.data.role)} cancelTo={rolePath(slug)} save={(v) => updateRole(slug, toInput(v))} />;
}

/** Add role (`/roles/new`) and Edit role (`/roles/:slug/edit`). */
export function RoleFormScreen() {
  const slug = useParams().slug;
  const title = slug === undefined ? 'Add role' : 'Edit role';
  useDocumentTitle(title);
  return (
    <section className="screen" aria-labelledby="screen-title">
      <Link to={slug === undefined ? '/roles' : rolePath(slug)} className="back-link">{slug === undefined ? '← Roles' : '← Back to the role'}</Link>
      <h1 id="screen-title">{title}</h1>
      {slug === undefined ? <RoleForm initial={emptyValues()} cancelTo="/roles" save={(v) => createRole(toInput(v))} /> : <EditRole slug={slug} />}
    </section>
  );
}
