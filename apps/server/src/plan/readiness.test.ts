import { describe, expect, it } from 'vitest';
import { readinessOf } from './readiness.ts';
import { fact } from './testing.ts';

const target = { layer: 'northwind', round: 'Onsite', category: 'behavioral', target: 3.5 };

describe('readinessOf', () => {
  it('is not measured without a graded session of the category for the role', () => {
    expect(readinessOf(target, [fact('a', { score: 4 }), fact('b', { role: 'northwind', type: 'coding', score: 4 }), fact('c', { role: 'northwind' })])).toEqual({ mean: null, sessions: 0, label: 'not-measured' });
  });

  it('averages the latest three graded sessions and labels against the target', () => {
    const facts = [3, 4, 4, 3.7].map((score, i) => fact(`s${i}`, { role: 'northwind', score, started: `2026-12-1${i}T10:00:00.000Z` }));
    expect(readinessOf(target, facts)).toEqual({ mean: 3.9, sessions: 3, label: 'on-track' });
  });

  it('says almost there within half a point and needs work below that', () => {
    expect(readinessOf(target, [fact('a', { role: 'northwind', score: 3 })]).label).toBe('almost');
    expect(readinessOf(target, [fact('a', { role: 'northwind', score: 2.9 })]).label).toBe('needs-work');
  });

  it('prefers the round’s own sessions when there are any', () => {
    const facts = [fact('a', { role: 'northwind', score: 2, round: 'Onsite' }), fact('b', { role: 'northwind', score: 5, started: '2026-12-23T10:00:00.000Z' })];
    expect(readinessOf(target, facts)).toMatchObject({ mean: 2, sessions: 1 });
  });

  it('counts every session for a foundation target', () => {
    expect(readinessOf({ layer: 'foundation', category: 'behavioral', target: 3 }, [fact('a', { role: 'kestrel', score: 3 }), fact('b', { score: 4 })])).toEqual({ mean: 3.5, sessions: 2, label: 'on-track' });
  });
});
