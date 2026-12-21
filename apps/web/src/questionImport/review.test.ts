import type { ImportRow } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { checkedCount, choose, confirmItems, doneCounts, initialReview, toggle } from './review.ts';

const draft = (text: string, category?: string, subcategory?: string) => ({ text, tracks: ['em' as const], levels: [], tags: [], signals: [], followUps: [], ...(category ? { category, subcategory } : {}) });

const rows: ImportRow[] = [
  { key: 'r1', file: 'a.csv', location: 'row 2', status: 'new', draft: draft('One', 'behavioral', 'conflict'), guess: 'file', errors: [] },
  { key: 'r2', file: 'a.csv', location: 'row 3', status: 'duplicate', draft: draft('Two', 'behavioral', 'conflict'), guess: 'file', duplicateOf: { kind: 'question', id: 'q', title: 'Q' }, errors: [] },
  { key: 'r3', file: 'a.csv', location: 'row 4', status: 'needs-category', draft: draft('Three'), guess: 'none', errors: [] },
  { key: 'r4', file: 'a.csv', location: 'row 5', status: 'error', errors: [{ field: 'text', message: 'Missing question text.' }] },
  { key: 'r5', file: 'notes.txt', status: 'skipped', errors: [{ message: 'Not a .md file.' }] },
];

describe('initialReview', () => {
  it('checks new rows only and keeps each row\'s category', () => {
    const review = initialReview(rows);

    expect(review).toEqual({
      r1: { checked: true, choice: { category: 'behavioral', subcategory: 'conflict' } },
      r2: { checked: false, choice: { category: 'behavioral', subcategory: 'conflict' } },
      r3: { checked: false },
      r4: { checked: false },
      r5: { checked: false },
    });
    expect(checkedCount(review)).toBe(1);
  });
});

describe('toggle', () => {
  it('checks a duplicate to keep both', () => {
    expect(toggle(initialReview(rows), rows[1]!, true).r2?.checked).toBe(true);
  });

  it('cannot check a row without a category, an error or a skipped file', () => {
    let review = initialReview(rows);
    for (const row of rows.slice(2)) review = toggle(review, row, true);

    expect(checkedCount(review)).toBe(1);
  });
});

describe('choose', () => {
  it('checks a row that needed a category when one is chosen, and keeps a later uncheck', () => {
    let review = choose(initialReview(rows), rows[2]!, { category: 'coding', subcategory: 'graphs' });
    expect(review.r3).toEqual({ checked: true, choice: { category: 'coding', subcategory: 'graphs' } });

    review = toggle(review, rows[2]!, false);
    review = choose(review, rows[2]!, { category: 'coding', subcategory: 'trees' });
    expect(review.r3).toEqual({ checked: false, choice: { category: 'coding', subcategory: 'trees' } });
  });

  it('leaves the check of a row that already had a category', () => {
    expect(choose(initialReview(rows), rows[1]!, { category: 'coding', subcategory: 'graphs' }).r2?.checked).toBe(false);
  });
});

describe('confirmItems', () => {
  it('lists the checked rows in review order with their chosen categories', () => {
    let review = choose(initialReview(rows), rows[2]!, { category: 'coding', subcategory: 'graphs' });
    review = choose(review, rows[0]!, { category: 'behavioral', subcategory: 'failure' });

    expect(confirmItems(rows, review).map((i) => [i.draft.text, i.draft.category, i.draft.subcategory])).toEqual([
      ['One', 'behavioral', 'failure'],
      ['Three', 'coding', 'graphs'],
    ]);
  });
});

describe('doneCounts', () => {
  it('counts skipped duplicates, rows with errors, other unchecked rows and skipped files', () => {
    expect(doneCounts(rows, initialReview(rows))).toEqual({ duplicates: 1, errors: 1, unchecked: 1, skippedFiles: 1 });
  });
});
