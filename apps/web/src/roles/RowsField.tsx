import { fieldId, type RoleFormErrors } from './roleForm.ts';

export interface Column<Row> {
  key: keyof Row & string;
  label: string;
  type: 'text' | 'date' | 'email' | 'url' | 'checkbox';
}

interface RowsFieldProps<Row> {
  legend: string;
  /** "Round": rows are "Round 1", "Round 2"…; buttons "Add round", "Remove round 2". */
  noun: string;
  addLabel: string;
  path: string;
  rows: Row[];
  columns: Column<Row>[];
  empty: Row;
  errors: RoleFormErrors;
  onChange: (rows: Row[]) => void;
}

function Cell<Row>({ column, row, at, name, error, set }: { column: Column<Row>; row: Row; at: string; name: string; error?: string; set: (value: string | boolean) => void }) {
  const id = fieldId(at);
  if (column.type === 'checkbox') {
    return <label className="checkbox"><input id={id} type="checkbox" checked={Boolean(row[column.key])} onChange={(e) => set(e.target.checked)} />{column.label}</label>;
  }
  return (
    <div className="field">
      <label htmlFor={id} className="hint">{column.label}</label>
      <input id={id} className="input" type={column.type} aria-label={name} value={String(row[column.key] ?? '')} aria-invalid={error !== undefined}
        aria-describedby={error ? `${id}-error` : undefined} onChange={(e) => set(e.target.value)} />
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}

/** A list of small records (rounds, people, links) with Add and Remove per row (contracts/ui.md). */
export function RowsField<Row extends object>({ legend, noun, addLabel, path, rows, columns, empty, errors, onChange }: RowsFieldProps<Row>) {
  const lower = noun.toLowerCase();
  const update = (i: number, key: keyof Row, value: string | boolean) => onChange(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  return (
    <fieldset className="field rows-field">
      <legend>{legend}</legend>
      {rows.map((row, i) => (
        <fieldset key={i} className="rows-row" aria-label={`${noun} ${i + 1}`}>
          {columns.map((c) => (
            <Cell key={c.key} column={c} row={row} at={`${path}.${i}.${c.key}`} name={`${noun} ${i + 1} ${c.label.toLowerCase()}`} error={errors[`${path}.${i}.${c.key}`]} set={(v) => update(i, c.key, v)} />
          ))}
          <button type="button" className="button-ghost" aria-label={`Remove ${lower} ${i + 1}`} onClick={() => onChange(rows.filter((_, j) => j !== i))}>Remove</button>
        </fieldset>
      ))}
      <button type="button" className="button" onClick={() => onChange([...rows, { ...empty }])}>{addLabel}</button>
    </fieldset>
  );
}
