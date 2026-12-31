/**
 * The app server's clock (031, D-494 to D-497). Normally the real time. The gate screenshot run sets
 * INTERVIEW_PREP_FIXED_NOW to an ISO instant so its fixtures never go stale: time then starts at that
 * instant and flows at the normal rate, so live timers still work. Honoured only in test mode (the
 * fake AI provider), so it can never move the date in real use.
 */

export const FIXED_NOW_ENV = 'INTERVIEW_PREP_FIXED_NOW';

export interface AppClock {
  /** Milliseconds since the epoch, as `Date.now()`. */
  now: () => number;
  /** The fixed starting instant, or null on the real clock. */
  fixedAt: number | null;
}

interface ClockOptions {
  env: Readonly<Record<string, string | undefined>>;
  /** True with the fake AI provider (AI_PROVIDER=fake). */
  testMode: boolean;
  realNow?: () => number;
  log?: Pick<Console, 'info' | 'warn'>;
}

export function appClock({ env, testMode, realNow = Date.now, log = console }: ClockOptions): AppClock {
  const value = env[FIXED_NOW_ENV];
  if (!value) return { now: realNow, fixedAt: null };
  if (!testMode) {
    log.warn(`${FIXED_NOW_ENV} is ignored: a fixed clock is only used with the fake AI provider (test mode).`);
    return { now: realNow, fixedAt: null };
  }
  const fixedAt = Date.parse(value);
  if (Number.isNaN(fixedAt)) throw new Error(`${FIXED_NOW_ENV} must be an ISO date and time, like 2026-12-30T09:00:00-05:00; got "${value}".`);
  const startedAt = realNow();
  log.info(`Clock: fixed, starting at ${new Date(fixedAt).toISOString()} (${FIXED_NOW_ENV}, test mode).`);
  return { now: () => fixedAt + (realNow() - startedAt), fixedAt };
}
