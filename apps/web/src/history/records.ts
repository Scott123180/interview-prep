import type { CoachChatEntry, HistoryEntry, HistoryList } from '@interview-prep/shared';

/** One row of the Sessions tab (030): a session or a coach conversation. */
export type HistoryRecord =
  | { kind: 'session'; id: string; startedAt: string; planWeek: number | null; entry: HistoryEntry }
  | { kind: 'chat'; id: string; startedAt: string; planWeek: number | null; entry: CoachChatEntry };

const newestFirst = (a: HistoryRecord, b: HistoryRecord) => Date.parse(b.startedAt) - Date.parse(a.startedAt) || b.id.localeCompare(a.id);

/** Sessions and coach chats in one list, newest first by start (FR-001). */
export function recordsOf(list: Pick<HistoryList, 'sessions' | 'chats'>): HistoryRecord[] {
  const sessions = list.sessions.map((entry): HistoryRecord => ({ kind: 'session', id: entry.id, startedAt: entry.startedAt, planWeek: entry.planWeek, entry }));
  const chats = list.chats.map((entry): HistoryRecord => ({ kind: 'chat', id: entry.id, startedAt: entry.startedAt, planWeek: entry.planWeek, entry }));
  return [...sessions, ...chats].sort(newestFirst);
}
