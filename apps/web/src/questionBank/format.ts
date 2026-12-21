import type { CollectionSummary, QuestionSummary } from '@interview-prep/shared';

/** "1 question", "3 questions". */
export const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** The source column: where a question came from, marking the person's copies of built-in ones. */
export function sourceLabel(q: Pick<QuestionSummary, 'source' | 'origin'>): string {
  if (q.source === 'built-in' && q.origin === 'library') return 'built-in (your copy)';
  return q.source === 'ai' ? 'AI' : q.source;
}

const KIND_LABELS: Record<CollectionSummary['kind'], string> = { hand: 'hand-picked', coach: 'built by the coach', import: 'imported', smart: 'smart' };

export const kindLabel = (kind: CollectionSummary['kind']) => KIND_LABELS[kind];
