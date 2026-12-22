import type { ImportRow, PreviewResponse, TaxonomyWithCounts } from '@interview-prep/shared';
import { type Choice, checkedCount, type Review } from './review.ts';
import { placeOf, plural, problemsOf, statusOf, titleOf } from './rowText.ts';

interface Props {
  preview: PreviewResponse;
  review: Review;
  taxonomy: TaxonomyWithCounts | undefined;
  busy: boolean;
  onToggle: (row: ImportRow, checked: boolean) => void;
  onChoose: (row: ImportRow, choice: Choice) => void;
  onImport: () => void;
  onBack: () => void;
  /** What was read, when not files (pasted text, an inbox item). */
  summary?: string;
}

const valueOf = (choice: Choice | undefined) => (choice ? `${choice.category}/${choice.subcategory}` : '');

function CategoryPicker({ row, choice, taxonomy, onChoose }: { row: ImportRow; choice: Choice | undefined; taxonomy: TaxonomyWithCounts | undefined; onChoose: Props['onChoose'] }) {
  const pick = (value: string) => {
    const [category, subcategory] = value.split('/');
    if (category && subcategory) onChoose(row, { category, subcategory });
  };
  return (
    <select className="select" aria-label={`Category for ${titleOf(row)}`} value={valueOf(choice)} onChange={(e) => pick(e.target.value)}>
      {!choice && <option value="">Choose a category…</option>}
      {taxonomy?.categories.map((c) => (
        <optgroup key={c.id} label={c.name}>
          {c.subcategories.map((s) => <option key={s.id} value={`${c.id}/${s.id}`}>{`${c.name} › ${s.name}`}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

function QuestionRow({ row, review, taxonomy, onToggle, onChoose }: { row: ImportRow; review: Review } & Pick<Props, 'taxonomy' | 'onToggle' | 'onChoose'>) {
  const state = review[row.key];
  const title = titleOf(row);
  return (
    <tr className={state?.checked ? 'row-checked' : undefined}>
      <td>
        <input type="checkbox" aria-label={`Import ${title}`} checked={state?.checked ?? false} disabled={!state?.choice} onChange={(e) => onToggle(row, e.target.checked)} />
      </td>
      <td>
        <span className="import-title">{title}</span>
        <span className="hint">{placeOf(row)}</span>
      </td>
      <td><CategoryPicker row={row} choice={state?.choice} taxonomy={taxonomy} onChoose={onChoose} /></td>
      <td className={`import-status import-status-${row.status}`}>
        {statusOf(row)}
        {row.note && <span className="hint">{row.note}</span>}
      </td>
    </tr>
  );
}

function ProblemRow({ row }: { row: ImportRow }) {
  return (
    <tr>
      <td />
      <td><span className="hint">{placeOf(row)}</span></td>
      <td>—</td>
      <td className="import-status import-status-error">
        {problemsOf(row).map((p) => <span key={p}>{p}</span>)}
        <span className="hint">{row.status === 'skipped' ? 'Skipped' : 'Not imported'}</span>
      </td>
    </tr>
  );
}

/** Step 2: every question found, with its category, duplicate status or problem (FR-013 to FR-018). */
export function ReviewStep({ preview, review, taxonomy, busy, onToggle, onChoose, onImport, onBack, summary }: Props) {
  const count = checkedCount(review);
  return (
    <div className="import-review">
      <p>{summary ?? `Found ${plural(preview.questionCount, 'question')} in ${plural(preview.fileCount, 'file')}.`} Check the categories, then import.</p>
      <div className="table-wrap">
        <table className="question-table import-table" aria-label="Questions found">
          <thead>
            <tr><th scope="col">Import</th><th scope="col">Question</th><th scope="col">Category</th><th scope="col">Status</th></tr>
          </thead>
          <tbody>
            {preview.rows.map((row) => (row.draft ? <QuestionRow key={row.key} row={row} review={review} taxonomy={taxonomy} onToggle={onToggle} onChoose={onChoose} /> : <ProblemRow key={row.key} row={row} />))}
          </tbody>
        </table>
      </div>
      <div className="actions">
        <button type="button" className="button-primary" disabled={count === 0 || busy} onClick={onImport}>{`Import ${plural(count, 'question')}`}</button>
        <button type="button" className="button" onClick={onBack}>Back</button>
      </div>
    </div>
  );
}
