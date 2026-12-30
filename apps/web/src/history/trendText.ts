import type { ChangeDirection } from '@interview-prep/shared';

/** Wording of the Trends tab (specs/022-trends/research.md R7). */

/** A rubric item against the 30 days before: "↑ from 1.9", "↓ from 3.1", "flat", or nothing. */
export function scoreChangeText(item: { change: ChangeDirection | null; previous: number | null }): string {
  if (item.change === null || item.previous === null) return '';
  if (item.change === 'steady') return 'flat';
  return `${item.change === 'up' ? '↑' : '↓'} from ${item.previous}`;
}

/** A rate (fillers per minute, pace) against the 30 days before: "down from 6.8", "up from 3", "steady". */
export function rateChangeText(change: ChangeDirection | null, previous: number | null): string {
  if (change === null || previous === null) return '';
  return change === 'steady' ? 'steady' : `${change} from ${previous}`;
}

/** Seconds as m:ss. */
export function minutesText(seconds: number): string {
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
