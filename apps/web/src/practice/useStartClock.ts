import { useCallback, useLayoutEffect, useRef } from 'react';
import { markStart, NEW_CLOCK, setReady, type StartClock, startMs } from './startClock.ts';

/**
 * The time to start of the current turn (026, D-444). `turnKey` changes with every interviewer
 * turn and starts a new clock; `ready` says whether the question is delivered and answerable now.
 * A layout effect, so the ready time is taken when the question is committed to the screen, before
 * anyone can react to it; a passive effect may run later and lose that time (031, D-376 hunt).
 */
export function useStartClock(turnKey: number, ready: boolean) {
  const clock = useRef<{ key: number; value: StartClock }>({ key: turnKey, value: NEW_CLOCK });
  useLayoutEffect(() => {
    if (clock.current.key !== turnKey) clock.current = { key: turnKey, value: NEW_CLOCK };
    clock.current.value = setReady(clock.current.value, ready, Date.now());
  }, [turnKey, ready]);
  const start = useCallback((at: number = Date.now()) => {
    clock.current.value = markStart(clock.current.value, at);
  }, []);
  const take = useCallback(() => startMs(clock.current.value), []);
  return { start, take };
}
