import type { CollectionSummary, QuestionList as QuestionListData, TaxonomyWithCounts } from '@interview-prep/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { type BankView, breadcrumb, categoryLabel } from './bankView.ts';
import { CollectionActions } from './CollectionActions.tsx';
import { sourceLabel } from './format.ts';
import { SelectionBar } from './SelectionBar.tsx';
import type { Loadable } from '../api/useApi.ts';

interface QuestionListProps {
  view: BankView;
  list: Loadable<QuestionListData>;
  taxonomy: TaxonomyWithCounts | undefined;
  collections: readonly CollectionSummary[];
  onClear: () => void;
  /** After a change to collections; `isError` marks a failure message. */
  onChanged: (message: string, isError?: boolean) => void;
  onCollectionDeleted: (message: string) => void;
}

/** Selected question ids, emptied whenever the view changes. */
function useSelection(viewKey: string) {
  const [selection, setSelection] = useState<{ key: string; ids: string[] }>({ key: viewKey, ids: [] });
  const ids = selection.key === viewKey ? selection.ids : [];
  const toggle = (id: string) => setSelection({ key: viewKey, ids: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] });
  const clear = () => setSelection({ key: viewKey, ids: [] });
  return { ids, toggle, clear };
}

function Rows({ data, taxonomy, selected, onToggle }: { data: QuestionListData; taxonomy: TaxonomyWithCounts | undefined; selected: string[]; onToggle: (id: string) => void }) {
  return (
    <div className="table-wrap">
      <table className="question-table" aria-label="Questions">
        <thead>
          <tr><th scope="col"><span className="visually-hidden">Select</span></th><th scope="col">Question</th><th scope="col">Category</th><th scope="col">Source</th></tr>
        </thead>
        <tbody>
          {data.questions.map((q) => (
            <tr key={q.id} aria-selected={selected.includes(q.id)}>
              <td><input type="checkbox" aria-label={`Select ${q.title}`} checked={selected.includes(q.id)} onChange={() => onToggle(q.id)} /></td>
              <td><Link to={`/question-bank/questions/${encodeURIComponent(q.id)}`}>{q.title}</Link>{q.verified === false && <> <span className="tag">Unverified</span></>}</td>
              <td>{categoryLabel(taxonomy, q.category, q.subcategory)}</td>
              <td>{sourceLabel(q)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The question list with its breadcrumb, Clear, selection and collection actions (wireframe note 4). */
export function QuestionList({ view, list, taxonomy, collections, onClear, onChanged, onCollectionDeleted }: QuestionListProps) {
  const selection = useSelection(JSON.stringify(view));
  const current = collections.find((c) => c.id === view.collection);
  const editable = current?.editable ? current : undefined;
  const targets = collections.filter((c) => c.editable && c.id !== view.collection);
  const filtered = Boolean(view.q ?? view.collection ?? view.category);
  const done = (message: string, isError?: boolean) => {
    if (!isError) selection.clear();
    onChanged(message, isError);
  };
  return (
    <section className="question-list" aria-labelledby="list-title">
      <div className="list-header">
        <h2 id="list-title">{breadcrumb(view, taxonomy, collections)}</h2>
        {filtered && <button type="button" className="button-ghost" onClick={onClear}>Clear</button>}
      </div>
      {editable && <CollectionActions key={editable.id} collection={editable} onRenamed={onChanged} onDeleted={onCollectionDeleted} />}
      {list.kind === 'loading' && <p className="hint">Loading questions…</p>}
      {list.kind === 'error' && <p className="status status-error">{list.error.message}</p>}
      {list.kind === 'ok' && list.data.total === 0 && <p>No questions match.</p>}
      {list.kind === 'ok' && list.data.total > 0 && <Rows data={list.data} taxonomy={taxonomy} selected={selection.ids} onToggle={selection.toggle} />}
      {selection.ids.length > 0 && <SelectionBar selected={selection.ids} targets={targets} current={editable} onDone={done} />}
    </section>
  );
}
