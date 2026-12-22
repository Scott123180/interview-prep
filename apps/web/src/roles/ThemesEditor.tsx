import type { RoleThemes, ThemesInput } from '@interview-prep/shared';
import { type FormEvent, useState } from 'react';
import { emptyRow, rowsOf, type ThemeRow, toInput } from './themesForm.ts';

interface EditorProps {
  themes: RoleThemes | null;
  busy: boolean;
  /** Why the last save failed; the edits stay. */
  failure: string;
  onSave: (input: ThemesInput) => void;
  onCancel: () => void;
}

function RowFields({ row, n, onChange, onRemove }: { row: ThemeRow; n: number; onChange: (row: ThemeRow) => void; onRemove: () => void }) {
  return (
    <li className="theme-edit-row">
      <label className="field">
        <span>{`Theme ${n} name`}</span>
        <input className="input" value={row.name} maxLength={60} onChange={(e) => onChange({ ...row, name: e.target.value })} />
      </label>
      <label className="field">
        <span>{`Theme ${n} keywords`}</span>
        <input className="input" value={row.keywords} placeholder="comma, separated" onChange={(e) => onChange({ ...row, keywords: e.target.value })} />
      </label>
      <button type="button" className="button-ghost" aria-label={`Remove theme ${n}`} onClick={onRemove}>Remove</button>
    </li>
  );
}

/** Edit names and keywords, remove themes and add your own; saving confirms the list (FR-013). */
export function ThemesEditor({ themes, busy, failure, onSave, onCancel }: EditorProps) {
  const [rows, setRows] = useState<ThemeRow[]>(() => (themes ? rowsOf(themes) : [emptyRow()]));
  const [error, setError] = useState('');
  const set = (i: number, row: ThemeRow) => setRows((all) => all.map((r, j) => (j === i ? row : r)));
  function submit(event: FormEvent) {
    event.preventDefault();
    const result = toInput(rows);
    if (!result.ok) return setError(result.message);
    setError('');
    onSave(result.input);
  }
  return (
    <form aria-label="Edit themes" className="themes-editor" onSubmit={submit}>
      <ol className="plain-list">
        {rows.map((row, i) => <RowFields key={i} row={row} n={i + 1} onChange={(r) => set(i, r)} onRemove={() => setRows((all) => all.filter((_, j) => j !== i))} />)}
      </ol>
      <div className="actions">
        <button type="button" className="button" onClick={() => setRows((all) => [...all, emptyRow()])}>Add theme</button>
        <button type="submit" className="button-primary" disabled={busy} aria-busy={busy}>{busy ? 'Saving themes…' : 'Save themes'}</button>
        <button type="button" className="button-ghost" onClick={onCancel}>Cancel</button>
      </div>
      {(error || failure) && <p role="alert" className="status status-error">{error || failure}</p>}
    </form>
  );
}
