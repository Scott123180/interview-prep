import { chatsExcluded, type HistoryList, sessionsExcluded } from '@interview-prep/shared';
import type { QueryState } from './query.ts';

const part = (shown: number, total: number, one: string, many: string) => `${shown === total ? shown : `${shown} of ${total}`} ${total === 1 ? one : many}`;

/** "4 sessions · 2 coach chats", "3 of 4 sessions · 1 of 2 coach chats" (FR-012); a kind the filters exclude is left out. */
export function summaryText(list: HistoryList, query: QueryState): string {
  // The server ignores a plan filter without a plan, so the line does too.
  const asked = { ...query, plan: list.plan ? query.plan : undefined };
  const parts: string[] = [];
  if (!sessionsExcluded(asked)) parts.push(part(list.sessions.length, list.total, 'session', 'sessions'));
  if (list.chatTotal > 0 && !chatsExcluded(asked)) parts.push(part(list.chats.length, list.chatTotal, 'coach chat', 'coach chats'));
  return parts.join(' · ');
}
