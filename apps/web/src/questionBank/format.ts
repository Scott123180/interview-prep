import type { CollectionSummary, QuestionSummary, Reference } from '@interview-prep/shared';

/** "1 question", "3 questions". */
export const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** The source column: where a question came from, marking the person's copies of built-in ones. */
export function sourceLabel(q: Pick<QuestionSummary, 'source' | 'origin'>): string {
  if (q.source === 'built-in' && q.origin === 'library') return 'built-in (your copy)';
  return q.source === 'ai' ? 'AI' : q.source;
}

const KIND_LABELS: Record<CollectionSummary['kind'], string> = { hand: 'hand-picked', coach: 'built by the coach', import: 'imported', smart: 'smart' };

export const kindLabel = (kind: CollectionSummary['kind']) => KIND_LABELS[kind];

/** A reference's byline: "Author · Publisher, 2017", "Author · read 2026-12-31" (032); '' when there is nothing to show. */
export function referenceByline(r: Reference): string {
  const publisher = [r.publisher, r.year].filter((part) => part !== undefined).join(', ');
  return [r.author, publisher, r.accessed ? `read ${r.accessed}` : undefined].filter(Boolean).join(' · ');
}
