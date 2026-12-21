import type { DuplicateOf, Question } from '@interview-prep/shared';
import { normalizeText } from './normalize.ts';

/** Finds rows whose normalized text matches an existing question or an earlier row (research R4, D-051). */
export interface DuplicateFinder {
  /** The match for this row, if any; a row without a match is remembered for later rows. */
  match(key: string, label: string, text: string): DuplicateOf | undefined;
}

export function createDuplicateFinder(existing: readonly Pick<Question, 'id' | 'title' | 'text'>[]): DuplicateFinder {
  const known = new Map<string, DuplicateOf>();
  const remember = (text: string, match: DuplicateOf) => {
    const key = normalizeText(text);
    if (key && !known.has(key)) known.set(key, match);
  };
  for (const q of existing) remember(q.text, { kind: 'question', id: q.id, title: q.title });
  for (const q of existing) remember(q.title, { kind: 'question', id: q.id, title: q.title });
  return {
    match(key, label, text) {
      const found = known.get(normalizeText(text));
      if (!found) remember(text, { kind: 'row', key, label });
      return found;
    },
  };
}
