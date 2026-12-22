import { COMPETENCY_GROUPS, type Competency, type CompetencyGroup, STAR_LABELS, STAR_PARTS, type StoryRole, type Track } from '@interview-prep/shared';
import type { ReactNode } from 'react';
import { hintLines, type StoryForm } from './storyForm.ts';

type Change = (patch: Partial<StoryForm>) => void;
interface Props {
  form: StoryForm;
  errors: Record<string, string>;
  onChange: Change;
  competencies: readonly Competency[];
  roles: readonly StoryRole[];
}

const GROUP_LABELS: Readonly<Record<CompetencyGroup, string>> = { behavioral: 'Behavioral', 'people-management': 'People management', values: 'Company values' };
const fieldId = (name: string) => `story-${name}`;
const toggled = <T,>(list: readonly T[], item: T, on: boolean) => (on ? [...list, item] : list.filter((x) => x !== item));

function described(name: string, errors: Record<string, string>) {
  return { id: fieldId(name), 'aria-invalid': errors[name] !== undefined, 'aria-describedby': errors[name] ? `${fieldId(name)}-error` : undefined };
}

function Field({ name, label, errors, children }: { name: string; label: string; errors: Record<string, string>; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={fieldId(name)}>{label}</label>
      {children}
      {errors[name] && <p id={`${fieldId(name)}-error`} className="field-error">{errors[name]}</p>}
    </div>
  );
}

function Checks<T extends string>({ legend, items, picked, onChange }: { legend: string; items: readonly { id: T; label: string }[]; picked: readonly T[]; onChange: (list: T[]) => void }) {
  if (items.length === 0) return null;
  return (
    <fieldset className="field">
      <legend>{legend}</legend>
      <div className="choices">
        {items.map((i) => (
          <label key={i.id} className="checkbox"><input type="checkbox" checked={picked.includes(i.id)} onChange={(e) => onChange(toggled(picked, i.id, e.target.checked))} /> {i.label}</label>
        ))}
      </div>
    </fieldset>
  );
}

function Competencies({ form, onChange, competencies }: Pick<Props, 'form' | 'onChange' | 'competencies'>) {
  return (
    <div className="story-competencies">
      {COMPETENCY_GROUPS.map((group) => (
        <Checks key={group} legend={GROUP_LABELS[group]} picked={form.competencies} onChange={(list) => onChange({ competencies: list })}
          items={competencies.filter((c) => c.group === group).map((c) => ({ id: c.id, label: c.companies.length > 0 ? `${c.name} (${c.companies.join(', ')})` : c.name }))} />
      ))}
    </div>
  );
}

/** The live hint (FR-009). */
export function StoryHint({ form }: { form: StoryForm }) {
  return (
    <div role="status" className="story-hint">
      <ul className="plain-list">{hintLines(form).map((line) => <li key={line}>{line}</li>)}</ul>
    </div>
  );
}

/** The editor's fields (contracts/ui.md): title, the four parts, notes, competencies, tracks, roles, metrics and strength. */
export function StoryFields({ form, errors, onChange, competencies, roles }: Props) {
  const text = (name: 'situation' | 'task' | 'action' | 'result' | 'notes', label: string, rows = 4) => (
    <Field key={name} name={name} label={label} errors={errors}>
      <textarea className="input textarea" rows={rows} value={form[name]} onChange={(e) => onChange({ [name]: e.target.value })} {...described(name, errors)} />
    </Field>
  );
  return (
    <>
      <Field name="title" label="Title" errors={errors}>
        <input className="input" type="text" value={form.title} onChange={(e) => onChange({ title: e.target.value })} {...described('title', errors)} />
      </Field>
      {STAR_PARTS.map((p) => text(p, STAR_LABELS[p]))}
      <StoryHint form={form} />
      {text('notes', 'Notes (optional)', 2)}
      <Competencies form={form} onChange={onChange} competencies={competencies} />
      <Checks<Track> legend="Tracks" items={[{ id: 'em', label: 'EM' }, { id: 'ic', label: 'IC' }]} picked={form.tracks} onChange={(tracks) => onChange({ tracks })} />
      <Checks legend="Roles it suits" items={roles.map((r) => ({ id: r.slug, label: r.name }))} picked={form.roles} onChange={(list) => onChange({ roles: list })} />
      <Field name="metrics" label="Metrics (one per line)" errors={errors}>
        <textarea className="input textarea" rows={2} value={form.metrics} onChange={(e) => onChange({ metrics: e.target.value })} {...described('metrics', errors)} />
      </Field>
      <Field name="strength" label="Strength" errors={errors}>
        <select className="input select" value={form.strength} onChange={(e) => onChange({ strength: e.target.value })} {...described('strength', errors)}>
          <option value="">Not rated</option>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={String(n)}>{`${n} of 5`}</option>)}
        </select>
      </Field>
    </>
  );
}
