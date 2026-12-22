import type { HistoryEntry, HistoryQuery } from '@interview-prep/shared';

/** An entry with what the filters need (subcategories, local day, folded search text). */
export interface Row {
  entry: HistoryEntry;
  subcategories: ReadonlySet<string>;
  /** Local `YYYY-MM-DD` of the start. */
  day: string;
  folded: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** The local calendar day of an ISO instant (the browser and the server share a clock and zone). */
export function localDay(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function matchesGrading(report: HistoryEntry['report'], grading: HistoryQuery['grading']): boolean {
  if (grading === undefined) return true;
  if (grading === 'not-graded') return report.state === 'none';
  if (grading === 'graded') return report.state === 'ready';
  return report.state === 'ready' && report.signal === grading;
}

/** Every filter of the query (AND) and every search term (FR-008 to FR-010). */
export function matchesQuery(row: Row, query: HistoryQuery, terms: readonly string[]): boolean {
  const { entry } = row;
  if (query.type !== undefined && entry.type.id !== query.type) return false;
  if (query.persona !== undefined && entry.persona.id !== query.persona) return false;
  if (query.role !== undefined && entry.role?.id !== query.role) return false;
  if (query.subcategory !== undefined && !row.subcategories.has(query.subcategory)) return false;
  if (!matchesGrading(entry.report, query.grading)) return false;
  if (query.from !== undefined && row.day < query.from) return false;
  if (query.to !== undefined && row.day > query.to) return false;
  return terms.every((t) => row.folded.includes(t));
}
