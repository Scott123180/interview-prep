import { describe, expect, it } from 'vitest';
import { roundBudgetsMs as phaseBudgetsMs, roundUsage as phaseUsage, roundPhases, type PhaseDef } from './phases.ts';

const DEFS: readonly PhaseDef<'a' | 'b' | 'c'>[] = [
  { id: 'a', name: 'A', minutes: 10 },
  { id: 'b', name: 'B', minutes: 20 },
  { id: 'c', name: 'C', minutes: 30 },
];
const MIN = 60_000;

describe('phaseBudgetsMs', () => {
  it('scales the base timeboxes to the session minutes in whole seconds', () => {
    const budgets = phaseBudgetsMs(DEFS, 60, { kind: 'minutes', minutes: 45 });
    expect(budgets.get('a')).toBe(7.5 * MIN);
    expect(budgets.get('c')).toBe(22.5 * MIN);
  });

  it('keeps the base timeboxes for a question-count length', () => {
    expect(phaseBudgetsMs(DEFS, 60, { kind: 'questions', count: 1 }).get('b')).toBe(20 * MIN);
  });
});

describe('phaseUsage', () => {
  it('adds every segment of a phase, the last one running to now', () => {
    const usage = phaseUsage(DEFS, [{ phase: 'a', atMs: 0 }, { phase: 'b', atMs: 1000 }, { phase: 'a', atMs: 3000 }], 3500);
    expect(usage.get('a')).toBe(1500);
    expect(usage.get('b')).toBe(2000);
    expect(usage.get('c')).toBe(0);
  });
});

describe('roundPhases', () => {
  it('marks the current, done, skipped and upcoming phases', () => {
    const phases = roundPhases(DEFS, 60, [{ phase: 'a', atMs: 0 }, { phase: 'c', atMs: 1000 }], 2000, { kind: 'questions', count: 1 });
    expect(phases.map((p) => p.state)).toEqual(['done', 'skipped', 'current']);
    expect(phases[2]).toMatchObject({ id: 'c', name: 'C', usedMs: 1000, budgetMs: 30 * MIN });
  });

  it('starts on the first phase with an empty timeline', () => {
    expect(roundPhases(DEFS, 60, [], 0, { kind: 'questions', count: 1 }).map((p) => p.state)).toEqual(['current', 'upcoming', 'upcoming']);
  });
});
