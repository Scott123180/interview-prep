import type { DesignPhaseView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { phaseLabel, phaseTime, tickPhases } from './phaseClock.ts';

const MIN = 60_000;
const phases: DesignPhaseView[] = [
  { id: 'requirements', name: 'Requirements', budgetMs: 5 * MIN, usedMs: 6 * MIN, state: 'done' },
  { id: 'estimates', name: 'Estimates', budgetMs: 5 * MIN, usedMs: 0, state: 'skipped' },
  { id: 'api', name: 'API', budgetMs: 5 * MIN, usedMs: 2 * MIN, state: 'current' },
  { id: 'data-model', name: 'Data model', budgetMs: 5 * MIN, usedMs: 0, state: 'upcoming' },
];

describe('tickPhases', () => {
  it('adds the time passed since the view to the current phase only', () => {
    const ticked = tickPhases(phases, 30_000);
    expect(ticked.map((p) => p.usedMs)).toEqual([6 * MIN, 0, 2 * MIN + 30_000, 0]);
    expect(tickPhases(phases, 0)).toBe(phases);
  });
});

describe('phaseTime and phaseLabel', () => {
  it('shows used of timebox, and over when past it', () => {
    expect(phaseTime(phases[2]!)).toBe('2:00 / 5:00');
    expect(phaseTime(phases[0]!)).toBe('6:00 / 5:00 · over');
  });

  it('names each phase button with its state and times', () => {
    expect(phaseLabel(phases[2]!)).toBe('API, current, 2:00 of 5:00');
    expect(phaseLabel(phases[1]!)).toBe('Estimates, skipped, 0:00 of 5:00');
    expect(phaseLabel(phases[0]!)).toBe('Requirements, done, 6:00 of 5:00, over');
  });
});
