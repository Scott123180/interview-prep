import type { ConfirmItem, QuestionsSuggestion } from '@interview-prep/shared';
import { BankError, type BatchItem } from '../questionBank/index.ts';
import type { FoundEntry } from '../questionImport/index.ts';

export const reportedCollectionName = (company: string) => `Reported: ${company}`;
export const reportedDescription = (company: string) => `Questions candidates report from ${company} interviews, collected by research. Unverified.`;

const normal = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();

/** The reported questions as import entries, for 004's review (duplicates, category guess). */
export function reportedEntries(suggestion: QuestionsSuggestion): FoundEntry[] {
  return suggestion.items.map((q) => (q.category ? { text: q.text, category: q.category } : { text: q.text }));
}

/**
 * The confirmed rows as a write batch: each one unverified with the first source address of its
 * report (D-292). A row that is not one of the reported questions is refused.
 */
export function reportedBatch(items: readonly ConfirmItem[], suggestion: QuestionsSuggestion, urlOf: (n: number) => string): BatchItem[] {
  const byText = new Map(suggestion.items.map((q) => [normal(q.text), q]));
  const fields = items.flatMap((item, i) => (byText.has(normal(item.draft.text)) ? [] : [{ field: `items.${i}.text`, message: 'This question is not one of the reported questions.' }]));
  if (fields.length > 0) throw new BankError('validation_failed', 'Only the reported questions can be added here; nothing was saved.', 422, fields);
  return items.map(({ draft: { id, ...draft } }) => {
    const report = byText.get(normal(draft.text))!;
    return { draft, preferredId: id, extra: { verified: false, source_url: urlOf(report.sources[0]!) } };
  });
}
