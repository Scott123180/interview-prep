import { formatClock, type PhaseView } from '@interview-prep/shared';

/** The phases with the time passed since the view added to the current one (the clock ticks locally). */
export function tickPhases<P extends PhaseView>(phases: readonly P[], passedMs: number): readonly P[] {
  if (passedMs <= 0) return phases;
  return phases.map((p) => (p.state === 'current' ? { ...p, usedMs: p.usedMs + passedMs } : p));
}

const over = (p: PhaseView) => p.usedMs > p.budgetMs;

/** "2:10 / 5:00", with "· over" past the timebox. */
export const phaseTime = (p: PhaseView) => `${formatClock(p.usedMs)} / ${formatClock(p.budgetMs)}${over(p) ? ' · over' : ''}`;

/** The accessible name of a phase button: "<Phase>, <state>, <used> of <timebox>" (contracts/ui.md). */
export const phaseLabel = (p: PhaseView) => `${p.name}, ${p.state}, ${formatClock(p.usedMs)} of ${formatClock(p.budgetMs)}${over(p) ? ', over' : ''}`;
