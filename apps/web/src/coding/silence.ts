/** The silence nudge's clock (021 FR-014, D-345), kept pure so tests can drive it with any time. */

/** The "Silent m:ss" tag appears after this much quiet (wireframe note 5). */
export const SILENT_TAG_AFTER_MS = 10_000;

export interface SilenceInput {
  /** The last edit, message, interviewer turn or nudge. */
  lastActivityAt: number;
  now: number;
  silenceMs: number;
  /** Tests running, the interviewer replying, paused, ended or recording: the clock stops. */
  suppressed: boolean;
}

export interface SilenceState {
  silentMs: number;
  /** Show the tag. */
  showTag: boolean;
  /** Time to nudge. */
  due: boolean;
}

export function silenceState({ lastActivityAt, now, silenceMs, suppressed }: SilenceInput): SilenceState {
  if (suppressed) return { silentMs: 0, showTag: false, due: false };
  const silentMs = Math.max(0, now - lastActivityAt);
  return { silentMs, showTag: silentMs >= SILENT_TAG_AFTER_MS, due: silentMs >= silenceMs };
}
