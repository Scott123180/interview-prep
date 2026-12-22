import type { BriefSuggestions, FindingAction, FindingKind, FindingState } from '@interview-prep/shared';
import { BankError } from '../questionBank/index.ts';
import { clip } from './answer.ts';

/** The timeline event of a suggestion change (data-model.md Timeline events). */
export interface FindingEvent {
  action: 'accepted' | 'dismissed' | 'restored' | 'removed';
  finding: FindingKind;
  text: string;
}

export interface Step {
  suggestions: BriefSuggestions;
  event: FindingEvent;
}

const EVENT_TEXT_MAX = 2_000;
const MOVES: Record<FindingAction, { from: FindingState; to: FindingState; event: FindingEvent['action']; kinds: readonly FindingKind[] }> = {
  accept: { from: 'pending', to: 'accepted', event: 'accepted', kinds: ['values', 'persona'] },
  dismiss: { from: 'pending', to: 'dismissed', event: 'dismissed', kinds: ['values', 'persona', 'questions', 'level', 'process'] },
  restore: { from: 'dismissed', to: 'pending', event: 'restored', kinds: ['values', 'persona', 'questions', 'level', 'process'] },
  remove: { from: 'accepted', to: 'pending', event: 'removed', kinds: ['values'] },
};

const notPending = (message = 'This suggestion is not waiting for that.') => new BankError('not_pending', message, 409);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What the timeline says about a suggestion. */
function textOf(s: BriefSuggestions, kind: FindingKind): string {
  if (kind === 'values') return s.values!.items.map((v) => v.name).join(', ');
  if (kind === 'persona') return s.persona!.name;
  if (kind === 'questions') return plural(s.questions!.items.length, 'reported question');
  return s[kind]!.text;
}

/** One allowed move of data-model.md Suggestion transitions; any other is refused (409 not_pending). */
export function transition(suggestions: BriefSuggestions, kind: FindingKind, action: FindingAction): Step {
  const current = suggestions[kind];
  if (kind === 'questions' && action === 'accept') throw notPending('Use Review questions to pick the questions to keep.');
  const move = MOVES[action];
  if (!current || !move.kinds.includes(kind) || current.state !== move.from) throw notPending();
  const next = { ...suggestions, [kind]: { ...current, state: move.to } };
  return { suggestions: next, event: { action: move.event, finding: kind, text: clip(textOf(suggestions, kind), EVENT_TEXT_MAX) } };
}

/** The reported questions were imported into `collection` (spec FR-022). */
export function acceptQuestions(suggestions: BriefSuggestions, collection: string, name: string, count: number): Step {
  const current = suggestions.questions;
  if (!current || current.state !== 'pending') throw notPending();
  const text = `${plural(count, 'reported question')} to ${name}`;
  return { suggestions: { ...suggestions, questions: { ...current, state: 'accepted', collection } }, event: { action: 'accepted', finding: 'questions', text } };
}
