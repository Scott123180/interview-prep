import type { ConfirmItem, ImportRow } from '@interview-prep/shared';

/** A category › subcategory picked for a row. */
export interface Choice {
  category: string;
  subcategory: string;
}

export interface RowState {
  checked: boolean;
  choice?: Choice;
}

/** The person's review: one state per row key (data-model.md Review state). */
export type Review = Record<string, RowState>;

const choiceOf = (row: ImportRow): Choice | undefined =>
  row.draft?.category && row.draft.subcategory ? { category: row.draft.category, subcategory: row.draft.subcategory } : undefined;

/** New rows start checked; duplicates, rows needing a category, errors and skipped files do not. */
export function initialReview(rows: readonly ImportRow[]): Review {
  return Object.fromEntries(rows.map((row) => {
    const choice = choiceOf(row);
    return [row.key, { checked: row.status === 'new', ...(choice ? { choice } : {}) }];
  }));
}

/** Check or uncheck a row; only rows with a question and a category can be checked. */
export function toggle(review: Review, row: ImportRow, checked: boolean): Review {
  const state = review[row.key];
  if (!state || (checked && (!row.draft || !state.choice))) return review;
  return { ...review, [row.key]: { ...state, checked } };
}

/** Pick a row's category; a row that had none is checked by the first pick (D-054). */
export function choose(review: Review, row: ImportRow, choice: Choice): Review {
  const state = review[row.key];
  if (!state || !row.draft) return review;
  return { ...review, [row.key]: { checked: state.choice ? state.checked : true, choice } };
}

export const checkedCount = (review: Review) => Object.values(review).filter((s) => s.checked).length;

/** The checked rows as confirm items, in review order, with the chosen categories. */
export function confirmItems(rows: readonly ImportRow[], review: Review): ConfirmItem[] {
  return rows.flatMap((row) => {
    const state = review[row.key];
    return row.draft && state?.checked && state.choice ? [{ draft: { ...row.draft, ...state.choice } }] : [];
  });
}

/** What the Done step reports as not imported (FR-023). */
export function doneCounts(rows: readonly ImportRow[], review: Review) {
  const unchecked = rows.filter((r) => r.draft && !review[r.key]?.checked);
  return {
    duplicates: unchecked.filter((r) => r.status === 'duplicate').length,
    errors: rows.filter((r) => r.status === 'error').length,
    unchecked: unchecked.filter((r) => r.status !== 'duplicate').length,
    skippedFiles: rows.filter((r) => r.status === 'skipped').length,
  };
}
