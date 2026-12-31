import { useCallback, useEffect, useRef, useState } from 'react';

const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden';

/**
 * The attempt's time: what the file has, plus the time this page was open and visible (D-562).
 * `elapsed()` is the value sent with each save, run and hint; `ms` ticks each second for the timer.
 * `baseMs` is read once: the resumed attempt's saved time when the screen opens.
 */
export function useSoloClock(baseMs: number) {
  const counted = useRef(0);
  const since = useRef<number | null>(null);
  const base = useRef(baseMs);
  const [ms, setMs] = useState(baseMs);
  const elapsed = useCallback(() => base.current + counted.current + (since.current === null ? 0 : Date.now() - since.current), []);
  useEffect(() => {
    since.current = visible() ? Date.now() : null;
    const onVisibility = () => {
      if (!visible() && since.current !== null) {
        counted.current += Date.now() - since.current;
        since.current = null;
      } else if (visible() && since.current === null) since.current = Date.now();
    };
    document.addEventListener('visibilitychange', onVisibility);
    const timer = setInterval(() => setMs(elapsed()), 1000);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(timer);
    };
  }, [elapsed]);
  return { elapsed, ms };
}
