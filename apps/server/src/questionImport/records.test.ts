import { describe, expect, it } from 'vitest';
import { toRecord } from './records.ts';

describe('toRecord', () => {
  it('reads every known field into a draft, defaulting tracks to both', () => {
    const { draft, errors } = toRecord({
      id: 'my-q',
      title: ' Missed deadline ',
      text: 'Tell me about a missed deadline.',
      category: 'behavioral',
      subcategory: 'failure',
      levels: ['em', 'senior'],
      difficulty: 'Hard',
      tags: ['deadlines'],
      signals: ['Raised the risk early'],
      follow_ups: ['What would you change?'],
    });

    expect(errors).toEqual([]);
    expect(draft).toEqual({
      id: 'my-q',
      title: 'Missed deadline',
      text: 'Tell me about a missed deadline.',
      category: 'behavioral',
      subcategory: 'failure',
      tracks: ['em', 'ic'],
      levels: ['em', 'senior'],
      difficulty: 'hard',
      tags: ['deadlines'],
      signals: ['Raised the risk early'],
      followUps: ['What would you change?'],
    });
  });

  it('accepts the aliases question, type and followUps, and header-style keys in any case', () => {
    const { draft } = toRecord({ Question: 'Q?', TYPE: 'coding', followUps: ['Why?'], 'Follow-ups': undefined });

    expect(draft).toMatchObject({ text: 'Q?', category: 'coding', followUps: ['Why?'] });
  });

  it('splits list fields given as text on semicolons, and reads numbers as text', () => {
    const { draft } = toRecord({ text: 42, tags: 'a; b ;;c', levels: 'em;senior', tracks: 'IC' });

    expect(draft).toMatchObject({ text: '42', tags: ['a', 'b', 'c'], levels: ['em', 'senior'], tracks: ['ic'] });
  });

  it('ignores unknown keys', () => {
    expect(toRecord({ text: 'Q?', owner: 'me', nested: { a: 1 } }).draft).not.toHaveProperty('owner');
  });

  it('reports missing question text', () => {
    expect(toRecord({ title: 'No text', text: '  ' }).errors).toEqual([{ field: 'text', message: 'Missing question text.' }]);
  });

  it('reports values of the wrong shape, naming the file key', () => {
    const { errors } = toRecord({ text: 'Q?', title: { a: 1 }, tags: [{ a: 1 }], follow_ups: 5, tracks: ['manager'], difficulty: 'brutal' });

    expect(errors).toEqual([
      { field: 'title', message: 'Must be text.' },
      { field: 'tracks', message: 'Use em, ic.' },
      { field: 'difficulty', message: 'Use easy, medium or hard.' },
      { field: 'tags', message: 'Must be a list of text, or text separated by ";".' },
      { field: 'follow_ups', message: 'Must be a list of text, or text separated by ";".' },
    ]);
  });
});
