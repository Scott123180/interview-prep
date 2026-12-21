import type { Difficulty, Scale, TaxonomyWithCounts, Track } from '@interview-prep/shared';
import type { ReactNode } from 'react';
import type { Errors, FieldName, FormValues } from './questionForm.ts';

export const fieldId = (name: FieldName) => `question-${name}`;
const errorId = (name: FieldName) => `${fieldId(name)}-error`;

interface FieldsProps {
  values: FormValues;
  errors: Errors;
  taxonomy: TaxonomyWithCounts;
  scale: Scale | undefined;
  onChange: (patch: Partial<FormValues>) => void;
}

/** aria-invalid and aria-describedby for a field with an optional hint. */
function described(name: FieldName, errors: Errors, hasHint = false) {
  const ids = [hasHint ? `${fieldId(name)}-hint` : '', errors[name] ? errorId(name) : ''].filter(Boolean).join(' ');
  return { 'aria-invalid': errors[name] !== undefined, 'aria-describedby': ids || undefined };
}

function Field({ name, label, hint, errors, children }: { name: FieldName; label: string; hint?: string; errors: Errors; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={fieldId(name)}>{label}</label>
      {children}
      {hint && <p id={`${fieldId(name)}-hint`} className="hint">{hint}</p>}
      {errors[name] && <p id={errorId(name)} className="field-error">{errors[name]}</p>}
    </div>
  );
}

const toggle = <T,>(list: readonly T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

function Tracks({ values, errors, onChange }: Pick<FieldsProps, 'values' | 'errors' | 'onChange'>) {
  return (
    <fieldset className="checkbox-group" {...described('tracks', errors)}>
      <legend>Tracks</legend>
      {(['em', 'ic'] as Track[]).map((t, i) => (
        <label key={t} className="checkbox">
          <input type="checkbox" id={i === 0 ? fieldId('tracks') : undefined} checked={values.tracks.includes(t)} onChange={() => onChange({ tracks: toggle(values.tracks, t) })} />
          {t.toUpperCase()}
        </label>
      ))}
      {errors.tracks && <p id={errorId('tracks')} className="field-error">{errors.tracks}</p>}
    </fieldset>
  );
}

function Levels({ values, errors, scale, onChange }: Pick<FieldsProps, 'values' | 'errors' | 'scale' | 'onChange'>) {
  const tracks = scale ? (['em', 'ic'] as const).map((t) => scale.tracks[t]) : [];
  return (
    <fieldset className="field" {...described('levels', errors, true)}>
      <legend>Levels</legend>
      <p id={`${fieldId('levels')}-hint`} className="hint">Leave all unchecked for any level.</p>
      {tracks.map((track, ti) => (
        <fieldset key={track.name} className="checkbox-group">
          <legend className="hint">{`${track.name} levels`}</legend>
          {track.levels.map((l, li) => (
            <label key={l.id} className="checkbox">
              <input type="checkbox" id={ti === 0 && li === 0 ? fieldId('levels') : undefined} checked={values.levels.includes(l.id)} onChange={() => onChange({ levels: toggle(values.levels, l.id) })} />
              {l.name}
            </label>
          ))}
        </fieldset>
      ))}
      {errors.levels && <p id={errorId('levels')} className="field-error">{errors.levels}</p>}
    </fieldset>
  );
}

function CategoryFields({ values, errors, taxonomy, onChange }: Pick<FieldsProps, 'values' | 'errors' | 'taxonomy' | 'onChange'>) {
  const subcategories = taxonomy.categories.find((c) => c.id === values.category)?.subcategories ?? [];
  const pickCategory = (category: string) => onChange({ category, subcategory: taxonomy.categories.find((c) => c.id === category)?.subcategories[0]?.id ?? '' });
  return (
    <div className="field-row">
      <Field name="category" label="Category" errors={errors}>
        <select id={fieldId('category')} className="input select" value={values.category} onChange={(e) => pickCategory(e.target.value)} {...described('category', errors)}>
          {taxonomy.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field name="subcategory" label="Subcategory" errors={errors}>
        <select id={fieldId('subcategory')} className="input select" value={values.subcategory} onChange={(e) => onChange({ subcategory: e.target.value })} {...described('subcategory', errors)}>
          {subcategories.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </Field>
    </div>
  );
}

function TextFields({ values, errors, onChange }: Pick<FieldsProps, 'values' | 'errors' | 'onChange'>) {
  const text = (name: 'tags' | 'signals' | 'followUps', label: string, hint: string, multiline: boolean) => (
    <Field name={name} label={label} hint={hint} errors={errors}>
      {multiline
        ? <textarea id={fieldId(name)} className="input textarea" rows={4} value={values[name]} onChange={(e) => onChange({ [name]: e.target.value })} {...described(name, errors, true)} />
        : <input id={fieldId(name)} className="input" value={values[name]} onChange={(e) => onChange({ [name]: e.target.value })} autoComplete="off" {...described(name, errors, true)} />}
    </Field>
  );
  return (
    <>
      {text('tags', 'Tags', 'Separate tags with commas.', false)}
      {text('signals', 'Signals', 'What a strong answer shows, one per line.', true)}
      {text('followUps', 'Follow-ups', 'Questions the interviewer may ask next, one per line.', true)}
    </>
  );
}

/** Every field of the add/edit form (FR-014), with errors next to their fields (FR-020). */
export function QuestionFormFields({ values, errors, taxonomy, scale, onChange }: FieldsProps) {
  return (
    <>
      <Field name="title" label="Title" hint="Optional. The first line of the question is used when empty." errors={errors}>
        <input id={fieldId('title')} className="input" value={values.title} onChange={(e) => onChange({ title: e.target.value })} autoComplete="off" {...described('title', errors, true)} />
      </Field>
      <Field name="text" label="Question text" errors={errors}>
        <textarea id={fieldId('text')} className="input textarea" rows={5} value={values.text} onChange={(e) => onChange({ text: e.target.value })} {...described('text', errors)} />
      </Field>
      <CategoryFields values={values} errors={errors} taxonomy={taxonomy} onChange={onChange} />
      <Tracks values={values} errors={errors} onChange={onChange} />
      <Levels values={values} errors={errors} scale={scale} onChange={onChange} />
      <Field name="difficulty" label="Difficulty" errors={errors}>
        <select id={fieldId('difficulty')} className="input select" value={values.difficulty} onChange={(e) => onChange({ difficulty: e.target.value as '' | Difficulty })} {...described('difficulty', errors)}>
          <option value="">Not set</option>
          <option value="easy">easy</option>
          <option value="medium">medium</option>
          <option value="hard">hard</option>
        </select>
      </Field>
      <TextFields values={values} errors={errors} onChange={onChange} />
    </>
  );
}
