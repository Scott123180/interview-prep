import { MAX_START_MS } from '@interview-prep/shared';

/**
 * Time to start answering (026, D-444): the time in which the question was delivered and the
 * candidate could answer (session running, not paused, turn finished, interviewer voice silent),
 * up to the first start of an answer. Pure: times are passed in (research R2).
 */

export interface StartClock {
  /** Ready intervals as [from, to]; `to` is null while still ready. */
  readonly intervals: readonly (readonly [number, number | null])[];
  readonly startAt: number | null;
}

export const NEW_CLOCK: StartClock = { intervals: [], startAt: null };

const isReady = (clock: StartClock) => clock.intervals.at(-1)?.[1] === null;

/** Opens or closes a ready interval at `at`; a repeated report changes nothing. */
export function setReady(clock: StartClock, ready: boolean, at: number): StartClock {
  if (ready === isReady(clock)) return clock;
  if (ready) return { ...clock, intervals: [...clock.intervals, [at, null]] };
  const [from] = clock.intervals.at(-1)!;
  return { ...clock, intervals: [...clock.intervals.slice(0, -1), [from, at]] };
}

/** The answer started at `at` (which may lie in the past); the first start counts. */
export function markStart(clock: StartClock, at: number): StartClock {
  return clock.startAt === null ? { ...clock, startAt: at } : clock;
}

/**
 * Milliseconds of ready time before the start, or undefined before any start. Capped at the most
 * the server accepts, so a very long wait never gets the answer itself refused.
 */
export function startMs(clock: StartClock): number | undefined {
  const { startAt } = clock;
  if (startAt === null) return undefined;
  const total = clock.intervals.reduce((sum, [from, to]) => sum + Math.max(0, Math.min(to ?? startAt, startAt) - from), 0);
  return Math.min(MAX_START_MS, Math.round(total));
}
