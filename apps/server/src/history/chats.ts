import { COACH_MODE_LABELS, type CoachChatEntry } from '@interview-prep/shared';
import type { ConversationRecord } from '../coach/index.ts';
import { localDay } from './filter.ts';
import type { PlanContext } from './planContext.ts';

/** The searchable text of a conversation: its title, then each message, one per line. */
export function chatSearchText(record: ConversationRecord): string {
  return [record.front.title, ...record.messages.map((m) => m.text)].join('\n');
}

/** One coach row of History (data-model.md CoachChatEntry); `match` is set by the search. */
export function toChatEntry(id: string, record: ConversationRecord, plan: PlanContext): CoachChatEntry {
  const { front, messages } = record;
  return {
    id,
    title: front.title,
    mode: front.mode,
    modeName: COACH_MODE_LABELS[front.mode],
    startedAt: front.created,
    messageCount: messages.length,
    planChanges: front.proposals.filter((p) => p.state === 'applied').map((p) => p.summary),
    planWeek: plan.weekOf(localDay(front.created)),
    match: null,
  };
}
