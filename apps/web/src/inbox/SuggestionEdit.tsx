import type { Suggestion } from '@interview-prep/shared';
import { useId, useState } from 'react';
import { editBody, editErrors, editFieldsOf, editValuesOf, type EditValues } from './editForm.ts';

interface Props {
  suggestion: Suggestion;
  busy: boolean;
  serverErrors: Record<string, string>;
  onApply: (edit: Record<string, unknown>) => void;
  onCancel: () => void;
}

/** Edit then apply (FR-018): the kind's fields, checked like the role form. */
export function SuggestionEdit({ suggestion, busy, serverErrors, onApply, onCancel }: Props) {
  const id = useId();
  const [values, setValues] = useState<EditValues>(() => editValuesOf(suggestion));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const shown = { ...serverErrors, ...errors };
  function submit() {
    const found = editErrors(suggestion, values);
    setErrors(found);
    if (Object.keys(found).length === 0) onApply(editBody(suggestion, values));
  }
  return (
    <form className="suggestion-edit" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
      {editFieldsOf(suggestion).map((f) => {
        const inputId = `${id}-${f.name}`;
        const error = shown[f.name];
        const common = { id: inputId, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${inputId}-error` : undefined };
        const set = (value: string) => setValues((v) => ({ ...v, [f.name]: value }));
        return (
          <div key={f.name} className={f.type === 'checkbox' ? 'field field-check' : 'field'}>
            {f.type === 'checkbox' ? (
              <label htmlFor={inputId}><input {...common} type="checkbox" checked={values[f.name] === 'true'} onChange={(e) => set(e.target.checked ? 'true' : '')} /> {f.label}</label>
            ) : (
              <>
                <label htmlFor={inputId}>{f.label}</label>
                {f.type === 'select' && <select {...common} className="input select" value={values[f.name]} onChange={(e) => set(e.target.value)}>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>}
                {f.type === 'textarea' && <textarea {...common} className="input textarea" rows={3} value={values[f.name]} onChange={(e) => set(e.target.value)} />}
                {(f.type === 'text' || f.type === 'date' || f.type === 'email') && <input {...common} className="input" type={f.type} value={values[f.name]} onChange={(e) => set(e.target.value)} />}
              </>
            )}
            {error && <p id={`${inputId}-error`} className="field-error">{error}</p>}
          </div>
        );
      })}
      <div className="actions">
        <button type="submit" className="button-primary" disabled={busy}>{suggestion.kind === 'new-role' ? 'Create role' : 'Apply'}</button>
        <button type="button" className="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
