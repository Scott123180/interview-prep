import type { Taxonomy } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { guessCategory } from './categorize.ts';

const taxonomy: Taxonomy = {
  categories: [
    {
      id: 'behavioral',
      name: 'Behavioral',
      keywords: ['tell me about a time'],
      subcategories: [
        { id: 'conflict', name: 'Conflict', keywords: ['disagree', 'dispute'] },
        { id: 'failure', name: 'Failure', keywords: ['fail', 'mistake'] },
      ],
    },
    {
      id: 'people-management',
      name: 'People management',
      subcategories: [
        { id: 'hiring', name: 'Hiring', keywords: ['hire', 'recruit'] },
        { id: 'stakeholders', name: 'Stakeholders', keywords: ['exec', 'big o'] },
        { id: 'strategy', name: 'Strategy', keywords: ['planning'] },
      ],
    },
    { id: 'system-design', name: 'System design', keywords: ['design'], subcategories: [{ id: 'apis-rate-limits', name: 'APIs & rate limits', keywords: ['rate limit'] }] },
  ],
};

const guess = (fields: { text: string; title?: string; category?: string; subcategory?: string; tags?: string[] }) => guessCategory(taxonomy, { tags: [], ...fields });

describe('explicit category', () => {
  it('uses a category and subcategory given by id', () => {
    expect(guess({ text: 'Q', category: 'behavioral', subcategory: 'failure' })).toEqual({ category: 'behavioral', subcategory: 'failure', guess: 'file' });
  });

  it('matches names and underscores to ids', () => {
    expect(guess({ text: 'Q', category: 'people_management', subcategory: 'Hiring' })).toMatchObject({ category: 'people-management', subcategory: 'hiring', guess: 'file' });
    expect(guess({ text: 'Q', category: 'People Management', subcategory: 'strategy' })).toMatchObject({ category: 'people-management', guess: 'file' });
  });

  it('guesses the subcategory by keyword within the given category, else takes its first', () => {
    expect(guess({ text: 'How do you approach planning?', category: 'people-management' })).toEqual({ category: 'people-management', subcategory: 'strategy', guess: 'keywords' });
    expect(guess({ text: 'Anything', category: 'people-management' })).toEqual({ category: 'people-management', subcategory: 'hiring', guess: 'keywords' });
  });

  it('notes a subcategory the category does not have', () => {
    expect(guess({ text: 'Anything', category: 'behavioral', subcategory: 'zzz' })).toEqual({ category: 'behavioral', subcategory: 'conflict', guess: 'keywords', note: 'The file\'s subcategory "zzz" is not in Behavioral.' });
  });

  it('guesses by keyword when the category is not in the taxonomy, with a note', () => {
    expect(guess({ text: 'Tell me about a hire you regret.', category: 'finance' })).toEqual({
      category: 'people-management',
      subcategory: 'hiring',
      guess: 'keywords',
      note: 'The file\'s category "finance" is not in the taxonomy.',
    });
  });
});

describe('keyword guess', () => {
  it('prefers subcategory keywords over category keywords', () => {
    expect(guess({ text: 'Tell me about a time you had to hire fast.' })).toMatchObject({ category: 'people-management', subcategory: 'hiring' });
  });

  it('matches at the start of words only, and reads the title and tags too', () => {
    expect(guess({ text: 'Design a rate limiter.' })).toMatchObject({ subcategory: 'apis-rate-limits' });
    expect(guess({ text: 'Unrelated words.', tags: ['dispute'] })).toMatchObject({ subcategory: 'conflict' });
    expect(guess({ text: 'Nothing.', title: 'A mistake' })).toMatchObject({ subcategory: 'failure' });
    expect(guess({ text: 'A rehire question' })).toEqual({ guess: 'none' });
  });

  it('counts the names and ids of categories and subcategories', () => {
    expect(guess({ text: 'A conflict.' })).toMatchObject({ subcategory: 'conflict' });
    expect(guess({ text: 'A people management question.' })).toMatchObject({ category: 'people-management', subcategory: 'hiring' });
  });

  it('breaks ties in taxonomy order', () => {
    expect(guess({ text: 'A dispute that made me fail.' })).toMatchObject({ subcategory: 'conflict' });
  });

  it('returns no guess when nothing matches', () => {
    expect(guess({ text: 'What would your first ninety days look like?' })).toEqual({ guess: 'none' });
  });

  it('lets a keyword whose last word is five letters or more run on', () => {
    expect(guess({ text: 'How do you recruit?' })).toMatchObject({ subcategory: 'hiring' });
    expect(guess({ text: 'Recruiting in a hot market.' })).toMatchObject({ subcategory: 'hiring' });
    expect(guess({ text: 'Design a rate limiter.' })).toMatchObject({ subcategory: 'apis-rate-limits' });
  });

  it('matches a keyword whose last word is four letters or fewer as a whole word, or with an ending such as s, ed, er or ing (038)', () => {
    for (const text of ['Tell me about an exec.', 'Two execs disagreed.', 'You failed.', 'You failing.', 'A hired engineer.', 'Hires, quickly.'])
      expect(guess({ text })?.guess, text).toBe('keywords');
    expect(guess({ text: 'Two execs' })).toMatchObject({ subcategory: 'stakeholders' });
    expect(guess({ text: 'Hired' })).toMatchObject({ subcategory: 'hiring' });
  });

  it('does not match a short keyword inside a longer word (038)', () => {
    expect(guess({ text: 'Build a task execution engine.' })).toEqual({ guess: 'none' });
    expect(guess({ text: 'How do you execute a migration?' })).toEqual({ guess: 'none' });
    expect(guess({ text: 'A big organization.' })).toEqual({ guess: 'none' });
    expect(guess({ text: 'A failover drill.' })).toEqual({ guess: 'none' });
  });
});
