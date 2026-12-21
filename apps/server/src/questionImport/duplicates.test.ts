import { describe, expect, it } from 'vitest';
import { createDuplicateFinder } from './duplicates.ts';

const existing = [
  { id: 'under', title: 'Managing an underperformer', text: 'Tell me about managing an underperformer.' },
  { id: 'limit', title: 'Design a rate limiter', text: 'Design a rate limiter for a public API.' },
];

describe('createDuplicateFinder', () => {
  it('matches the normalized text of an existing question', () => {
    const finder = createDuplicateFinder(existing);

    expect(finder.match('r1', 'a.csv row 2', 'tell me about managing an  UNDERPERFORMER!!')).toEqual({ kind: 'question', id: 'under', title: 'Managing an underperformer' });
  });

  it('matches the title of an existing question', () => {
    expect(createDuplicateFinder(existing).match('r1', 'x', 'design a rate-limiter')).toEqual({ kind: 'question', id: 'limit', title: 'Design a rate limiter' });
  });

  it('matches an earlier row of the batch, naming it', () => {
    const finder = createDuplicateFinder(existing);

    expect(finder.match('r1', 'a.csv row 2', 'Shard a database.')).toBeUndefined();
    expect(finder.match('r4', 'a.csv row 5', 'shard a database!')).toEqual({ kind: 'row', key: 'r1', label: 'a.csv row 2' });
  });

  it('never matches empty text', () => {
    const finder = createDuplicateFinder([{ id: 'odd', title: '?', text: '!' }]);

    expect(finder.match('r1', 'x', '...')).toBeUndefined();
    expect(finder.match('r2', 'y', '...')).toBeUndefined();
  });
});
