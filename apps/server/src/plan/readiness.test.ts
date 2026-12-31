import { describe, expect, it } from 'vitest';
import { readinessOf } from './readiness.ts';
import { fact } from './testing.ts';

const target = { layer: 'northwind', round: 'Onsite', category: 'behavioral', target: 3.5 };

describe('readinessOf', () => {
  it('is not measured without a graded session of the category for the role', () => {
    expect(readinessOf(target, [fact('a', { score: 4 }), fact('b', { role: 'northwind', type: 'coding', score: 4 }), fact('c', { role: 'northwind' })])).toEqual({ mean: null, sessions: 0, label: 'not-measured', previous: null, trend: null });
  });

  it('averages the latest three graded sessions and labels against the target', () => {
    const facts = [3, 4, 4, 3.7].map((score, i) => fact(`s${i}`, { role: 'northwind', score, started: `2026-12-1${i}T10:00:00.000Z` }));
    expect(readinessOf(target, facts)).toEqual({ mean: 3.9, sessions: 3, label: 'on-track', previous: 3, trend: 'up' });
  });

  it('counts each graded loop round like any session of its round (023, FR-021)', () => {
    const loop = (n: number, score: number) => fact(`l${n}`, { role: 'northwind', round: 'Onsite', score, loop: { id: 'x-loop', round: n, of: 2 } });
    expect(readinessOf(target, [loop(1, 4), loop(2, 3), fact('ungraded', { role: 'northwind', round: 'Onsite', loop: { id: 'x-loop', round: 2, of: 2 } })])).toMatchObject({ mean: 3.5, sessions: 2, label: 'on-track' });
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
    expect(readinessOf({ layer: 'foundation', category: 'behavioral', target: 3 }, [fact('a', { role: 'kestrel', score: 3 }), fact('b', { score: 4 })])).toEqual({ mean: 3.5, sessions: 2, label: 'on-track', previous: null, trend: null });
  });

  it('compares the latest three with the up to three graded sessions before them', () => {
    const scored = (scores: number[]) => scores.map((score, i) => fact(`s${i}`, { role: 'northwind', score, started: `2026-12-${String(10 + i).padStart(2, '0')}T10:00:00.000Z` }));
    // Oldest first: 1 is ignored (seventh newest), then 2.5, 3, 3.2 are the earlier three, 3.4 3.4 3.4 the latest.
    expect(readinessOf(target, scored([1, 2.5, 3, 3.2, 3.4, 3.4, 3.4]))).toMatchObject({ mean: 3.4, previous: 2.9, trend: 'up' });
    expect(readinessOf(target, scored([3.6, 3.6, 3.6, 3, 3, 3]))).toMatchObject({ previous: 3.6, trend: 'down' });
    expect(readinessOf(target, scored([3.1, 3, 3, 3]))).toMatchObject({ mean: 3, previous: 3.1, trend: 'steady' });
  });

  it('keeps the label rule unchanged when a trend is added', () => {
    const facts = [2, 2, 2, 4, 4, 4].map((score, i) => fact(`s${i}`, { role: 'northwind', score, started: `2026-12-1${i}T10:00:00.000Z` }));
    expect(readinessOf(target, facts)).toMatchObject({ mean: 4, sessions: 3, label: 'on-track', previous: 2, trend: 'up' });
  });

  it('takes the earlier sessions from the round too when the round has sessions', () => {
    const facts = [
      fact('a', { role: 'northwind', round: 'Onsite', score: 2, started: '2026-12-01T10:00:00.000Z' }),
      ...[3, 3, 3].map((score, i) => fact(`r${i}`, { role: 'northwind', round: 'Onsite', score, started: `2026-12-1${i}T10:00:00.000Z` })),
      fact('other', { role: 'northwind', score: 5, started: '2026-12-05T10:00:00.000Z' }),
    ];
    expect(readinessOf(target, facts)).toMatchObject({ mean: 3, previous: 2, trend: 'up' });
  });

  it('is never moved by a solo coding attempt, which has no score (036)', () => {
    const codingTarget = { layer: 'foundation', category: 'coding', target: 3.5 };
    const solo = fact('s', { type: 'solo-coding', solo: { question: 'q', language: 'python', solved: true, withHelp: false, solveMs: 1, timeMs: 1, hints: 0, firstSubmit: true, submitted: true, hidden: null } });
    expect(readinessOf(codingTarget, [solo])).toMatchObject({ mean: null, sessions: 0, label: 'not-measured' });
  });
});
