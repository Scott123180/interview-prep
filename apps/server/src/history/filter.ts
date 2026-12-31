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
  if (!matchesPlan(entry, query.plan)) return false;
  return terms.every((t) => row.folded.includes(t));
}

function matchesPlan(entry: Pick<HistoryEntry, 'planWeek' | 'planItems'>, plan: HistoryQuery['plan']): boolean {
  if (plan === undefined) return true;
  if (plan === 'counted') return entry.planItems.length > 0;
  return entry.planWeek === Number(plan);
}

/** What the filters need of a coach conversation (030): local start day, plan week, folded search text. */
export interface ChatRow {
  day: string;
  planWeek: number | null;
  folded: string;
}

export { chatsExcluded, sessionsExcluded } from '@interview-prep/shared';

/** Dates, plan week and every search term (data-model.md Filter rules); call only when chats are not excluded. */
export function matchesChat(row: ChatRow, query: HistoryQuery, terms: readonly string[]): boolean {
  if (query.from !== undefined && row.day < query.from) return false;
  if (query.to !== undefined && row.day > query.to) return false;
  if (query.plan !== undefined && query.plan !== 'counted' && row.planWeek !== Number(query.plan)) return false;
  return terms.every((t) => row.folded.includes(t));
}
