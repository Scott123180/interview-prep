import { describe, expect, it } from 'vitest';
import { isFiltered, paramsFromQuery, queryFromParams } from './query.ts';

describe('History URL state', () => {
  it('reads the known parameters and drops empty and unknown ones', () => {
    const params = new URLSearchParams('type=behavioral&q=canary&grading=lean-hire&from=&other=1');
    expect(queryFromParams(params)).toEqual({ type: 'behavioral', q: 'canary', grading: 'lean-hire' });
  });

  it('writes the query back in a fixed order, without empty values', () => {
    expect(paramsFromQuery({ q: 'canary', type: 'behavioral', persona: '' }).toString()).toBe('type=behavioral&q=canary');
  });

  it('round-trips', () => {
    const query = { type: 'behavioral', subcategory: 'ownership', persona: 'bar-raiser', grading: 'graded', from: '2026-12-01', to: '2026-12-14', q: 'canary rollout' };
    expect(queryFromParams(paramsFromQuery(query))).toEqual(query);
  });

  it('says whether any filter is set', () => {
    expect(isFiltered({})).toBe(false);
    expect(isFiltered({ q: 'x' })).toBe(true);
  });
});
