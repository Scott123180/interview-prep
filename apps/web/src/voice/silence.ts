/** Hands-free end of turn from microphone levels, decided in the browser (research R7, D-242). */

export const CALIBRATION_MS = 500;
export const SILENCE_MS = 3000;
const FACTOR = 3;
const MIN_SPEECH_LEVEL = 0.02;

export type SilenceVerdict = 'calibrating' | 'waiting' | 'speech' | 'quiet' | 'end';

export function createSilenceDetector(options: { silenceMs?: number } = {}) {
  const silenceMs = options.silenceMs ?? SILENCE_MS;
  const background: number[] = [];
  let threshold: number | undefined;
  let heard = false;
  let quietSince: number | undefined;
  let startedAt: number | undefined;

  /** One RMS level (0-1) at time `at` (ms). */
  function push(level: number, at: number): SilenceVerdict {
    startedAt ??= at;
    if (threshold === undefined) {
      if (at - startedAt < CALIBRATION_MS) {
        background.push(level);
        return 'calibrating';
      }
      const mean = background.length ? background.reduce((a, b) => a + b, 0) / background.length : 0;
      threshold = Math.max(mean * FACTOR, MIN_SPEECH_LEVEL);
    }
    if (level > threshold) {
      heard = true;
      quietSince = undefined;
      return 'speech';
    }
    if (!heard) return 'waiting';
    quietSince ??= at;
    return at - quietSince >= silenceMs ? 'end' : 'quiet';
  }

  return { push };
}
