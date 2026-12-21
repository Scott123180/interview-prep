import type { TaxonomyWithCounts } from '@interview-prep/shared';

/** What the question bank shows, kept in the address (data-model.md BankView). */
export interface BankView {
  tab: 'categories' | 'collections';
  category?: string;
  subcategory?: string;
  collection?: string;
  q?: string;
}

const value = (params: URLSearchParams, key: string) => {
  const v = params.get(key)?.trim();
  return v ? v : undefined;
};

/** The view in the query string. A search replaces the filters; a collection replaces the category. */
export function parseView(params: URLSearchParams): BankView {
  const tab = params.get('tab') === 'collections' ? 'collections' : 'categories';
  const [q, collection, category] = [value(params, 'q'), value(params, 'collection'), value(params, 'category')];
  if (q) return { tab, q };
  if (collection) return { tab, collection };
  if (!category) return { tab };
  const subcategory = value(params, 'subcategory');
  return subcategory ? { tab, category, subcategory } : { tab, category };
}

/** The query string for a view; the default tab is left out. */
export function viewParams(view: BankView): URLSearchParams {
  const params = new URLSearchParams();
  if (view.tab === 'collections') params.set('tab', 'collections');
  for (const key of ['category', 'subcategory', 'collection', 'q'] as const) {
    const v = view[key];
    if (v) params.set(key, v);
  }
  return params;
}

/** The /api/questions parameters for a view. */
export function apiQuery(view: BankView): Record<string, string> {
  const { tab: _tab, ...rest } = view;
  return Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)) as Record<string, string>;
}

type Named = { id: string; name: string };

const nameOf = (items: readonly Named[] | undefined, id: string) => items?.find((i) => i.id === id)?.name ?? id;

/** "Category › Subcategory" by name, falling back to ids. */
export function categoryLabel(taxonomy: TaxonomyWithCounts | undefined, category: string, subcategory: string): string {
  const c = taxonomy?.categories.find((x) => x.id === category);
  return `${c?.name ?? category} › ${nameOf(c?.subcategories, subcategory)}`;
}

/** The list's breadcrumb (FR-005). */
export function breadcrumb(view: BankView, taxonomy: TaxonomyWithCounts | undefined, collections: readonly Named[]): string {
  if (view.q) return `Search: "${view.q}"`;
  if (view.collection) return `Collections › ${nameOf(collections, view.collection)}`;
  if (!view.category) return 'All questions';
  if (!view.subcategory) return nameOf(taxonomy?.categories, view.category);
  return categoryLabel(taxonomy, view.category, view.subcategory);
}
