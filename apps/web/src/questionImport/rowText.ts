import type { ImportRow } from '@interview-prep/shared';

const MAX_TITLE = 80;

/** "1 question", "3 questions". */
export const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** Where a row came from: "a.csv, row 4", or the file alone. */
export const placeOf = (row: Pick<ImportRow, 'file' | 'location'>) => (row.location ? `${row.file}, ${row.location}` : row.file);

/** The row's question as a short title: its title, else the first line of its text. */
export function titleOf(row: ImportRow): string {
  const text = row.draft?.title ?? row.draft?.text.split('\n')[0] ?? placeOf(row);
  return text.length > MAX_TITLE ? `${text.slice(0, MAX_TITLE - 1).trimEnd()}…` : text;
}

const GUESS: Record<NonNullable<ImportRow['guess']>, string> = { file: 'category from file', keywords: 'category guessed', none: '' };

/** The status cell: new (with how the category was chosen), duplicate (of what), needs a category. */
export function statusOf(row: ImportRow): string {
  if (row.status === 'duplicate' && row.duplicateOf) {
    return row.duplicateOf.kind === 'question' ? `Duplicate of “${row.duplicateOf.title}”` : `Same as ${row.duplicateOf.label}`;
  }
  if (row.status === 'needs-category') return 'Needs a category';
  return row.guess ? `New · ${GUESS[row.guess]}` : 'New';
}

/** Each problem of an error or skipped row: "<file>, <location>: <field> — <message>". */
export function problemsOf(row: ImportRow): string[] {
  return row.errors.map((e) => `${placeOf(row)}: ${e.field ? `${e.field} — ` : ''}${e.message}`);
}
