import type { TaxonomyWithCounts } from '@interview-prep/shared';
import type { BankView } from './bankView.ts';
import { plural } from './format.ts';

interface CategoriesPanelProps {
  taxonomy: TaxonomyWithCounts | undefined;
  view: BankView;
  onPick: (category: string, subcategory?: string) => void;
}

/** One card per category with its count and subcategory chips (wireframe question-bank note 2). */
export function CategoriesPanel({ taxonomy, view, onPick }: CategoriesPanelProps) {
  if (!taxonomy) return <p className="hint">Loading categories…</p>;
  return (
    <div className="card-grid">
      {taxonomy.categories.map((c) => (
        <div key={c.id} role="group" aria-labelledby={`category-${c.id}`} className="card category-card">
          <div className="category-card-title">
            <h3 id={`category-${c.id}`}>
              <button type="button" className="link-button" aria-label={`${c.name}, ${plural(c.questionCount, 'question')}`}
                aria-pressed={view.category === c.id && !view.subcategory} onClick={() => onPick(c.id)}>
                {c.name}
              </button>
            </h3>
            <span className="hint" aria-hidden="true">{c.questionCount}</span>
          </div>
          <div className="chips">
            {c.subcategories.map((s) => (
              <button key={s.id} type="button" className="chip" aria-label={`${s.name}, ${plural(s.questionCount, 'question')}`}
                aria-pressed={view.category === c.id && view.subcategory === s.id} onClick={() => onPick(c.id, s.id)}>
                {s.name} <span className="chip-count" aria-hidden="true">{s.questionCount}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
