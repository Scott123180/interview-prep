import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { silenceState } from './silence.ts';

interface SilenceOptions {
  /** Changes on every edit, answer, interviewer turn or run: the clock restarts. */
  activityKey: string;
  silenceMs: number;
  suppressed: boolean;
  /** Called once per silence when it is due (the server refuses repeats). */
  onDue: () => void;
  /** The clock; tests pass a fake one. */
  now?: () => number;
}

/** The silence clock on screen: ticks each second, nudges once when due (021 FR-014). */
export function useSilence({ activityKey, silenceMs, suppressed, onDue, now = Date.now }: SilenceOptions) {
  const [clock, setClock] = useState(() => {
    const at = now();
    return { key: activityKey, start: at, time: at };
  });
  // New activity restarts the clock now, adjusted while rendering. Not at the last tick: the
  // interval stops while suppressed, so that tick may be from before a pause or a reply.
  if (clock.key !== activityKey) {
    const at = now();
    setClock({ key: activityKey, start: at, time: at });
  }
  useEffect(() => {
    if (suppressed) return;
    const timer = setInterval(() => setClock((c) => ({ ...c, time: now() })), 1000);
    return () => clearInterval(timer);
  }, [suppressed, now]);
  const state = silenceState({ lastActivityAt: clock.start, now: clock.time, silenceMs, suppressed });
  const fired = useRef<string | undefined>(undefined);
  const due = useEffectEvent(onDue);
  useEffect(() => {
    const silence = `${clock.key}@${clock.start}`;
    if (!state.due || fired.current === silence) return;
    fired.current = silence;
    due();
  }, [state.due, clock.key, clock.start]);
  return state;
}
