import type { FieldError, LoadIssue } from '@interview-prep/shared';

/** File keys whose problems belong to a differently named form field (research R3). */
const FIELD_FOR_KEY: Record<string, string> = {
  title: 'title',
  text: 'text',
  category: 'category',
  subcategory: 'subcategory',
  difficulty: 'difficulty',
  tracks: 'tracks',
  levels: 'levels',
  tags: 'tags',
  signals: 'signals',
  follow_ups: 'followUps',
  id: 'title',
};

/** Load issues of a rendered question file → errors next to the form fields; several per field are joined. */
export function toFieldErrors(issues: readonly LoadIssue[]): FieldError[] {
  const byField = new Map<string, string[]>();
  for (const issue of issues) {
    const key = issue.field.split('.')[0]!;
    const field = Object.hasOwn(FIELD_FOR_KEY, key) ? FIELD_FOR_KEY[key]! : 'form';
    byField.set(field, [...(byField.get(field) ?? []), issue.message]);
  }
  return [...byField].map(([field, messages]) => ({ field, message: messages.join(' ') }));
}
