import { describe, expect, it } from 'vitest';
import { practiceParams } from './practiceLinks.ts';

const base = { layer: 'foundation', question: null, category: null, round: null };

describe('practiceParams', () => {
  it('prefills a foundation item with its question, else its type', () => {
    expect(practiceParams({ ...base, question: 'q1', category: 'behavioral' })).toEqual({ question: 'q1' });
    expect(practiceParams({ ...base, category: 'behavioral' })).toEqual({ type: 'behavioral' });
  });

  it('puts the role and round (empty when none) first for a role item', () => {
    expect(Object.entries(practiceParams({ ...base, layer: 'northwind', category: 'behavioral', round: 'Onsite' })!)).toEqual([['role', 'northwind'], ['round', 'Onsite'], ['type', 'behavioral']]);
    expect(practiceParams({ ...base, layer: 'northwind', question: 'q1' })).toEqual({ role: 'northwind', round: '', question: 'q1' });
  });

  it('drops the role when it is not active, and gives nothing without a question or type', () => {
    expect(practiceParams({ ...base, layer: 'northwind', category: 'behavioral' }, false)).toEqual({ type: 'behavioral' });
    expect(practiceParams(base)).toBeNull();
  });
});
