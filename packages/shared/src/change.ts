/** One rule for "did it move?" across Trends and readiness (specs/022-trends/research.md R5). */

export const CHANGE_DIRECTIONS = ['up', 'down', 'steady'] as const;
export type ChangeDirection = (typeof CHANGE_DIRECTIONS)[number];

/** Score changes under 0.2 points are steady (rubric items and readiness, D-370). */
export const SCORE_STEADY = 0.2;
/** Filler-rate changes under 0.5 per minute are steady. */
export const FILLERS_STEADY = 0.5;
/** Pace changes under 10 words per minute are steady. */
export const PACE_STEADY = 10;
/** Time-to-start changes under one second are steady (026). */
export const START_STEADY = 1;

/** The direction from `previous` to `current`, or null when either is missing. */
export function changeOf(current: number | null, previous: number | null, threshold: number): ChangeDirection | null {
  if (current === null || previous === null) return null;
  const diff = current - previous;
  if (Math.abs(diff) < threshold - 1e-9) return 'steady';
  return diff > 0 ? 'up' : 'down';
}
