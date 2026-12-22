import type { Taxonomy, Theme } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { themeScore } from './themeScore.ts';

const taxonomy: Taxonomy = {
  categories: [{ id: 'behavioral', name: 'Behavioral', subcategories: [{ id: 'ownership', name: 'Ownership', keywords: ['accountab', 'incident'] }, { id: 'conflict', name: 'Conflict' }] }],
};
const theme = (name: string, keywords: string[]): Theme => ({ name, keywords, quote: null, setBy: 'you' });
const question = (over: Partial<{ tags: string[]; subcategory: string; title: string; text: string }> = {}) => ({
  category: 'behavioral', subcategory: 'conflict', tags: [], title: 'A question', text: 'Tell me about a time.', ...over,
});

describe('themeScore', () => {
  it('scores 3 for a tag, 2 for the subcategory, 1 for the title or text and 0 otherwise', () => {
    const incidents = [theme('Incidents', ['incident'])];
    expect(themeScore(question({ tags: ['incident-response'] }), incidents, taxonomy)).toBe(3);
    expect(themeScore(question({ subcategory: 'ownership' }), incidents, taxonomy)).toBe(2);
    expect(themeScore(question({ text: 'Walk me through an Incident you led.' }), incidents, taxonomy)).toBe(1);
    expect(themeScore(question(), incidents, taxonomy)).toBe(0);
  });

  it('takes the best match per theme and sums over themes, matching the start of words only', () => {
    const themes = [theme('Incidents', ['incident']), theme('Conflict', ['disagree']), theme('Hiring', ['hire'])];
    expect(themeScore(question({ tags: ['incident'], text: 'An incident and a disagreement.' }), themes, taxonomy)).toBe(3 + 2);
    expect(themeScore(question({ text: 'We rehired them.' }), [theme('Hiring', ['hire'])], taxonomy)).toBe(0);
  });

  it('is 0 without themes', () => {
    expect(themeScore(question({ tags: ['incident'] }), [], taxonomy)).toBe(0);
  });
});
