import { describe, expect, it, vi } from 'vitest';
import { appClock, FIXED_NOW_ENV } from './clock.ts';

const FIXED = '2026-12-30T09:00:00-05:00';
const FIXED_MS = Date.parse(FIXED);

function setup(env: Record<string, string | undefined>, testMode: boolean) {
  let real = 1_000_000;
  const log = { info: vi.fn(), warn: vi.fn() };
  const clock = appClock({ env, testMode, realNow: () => real, log });
  return { clock, log, advance: (ms: number) => (real += ms) };
}

describe('appClock', () => {
  it('uses the real clock when no fixed instant is set', () => {
    const { clock, log, advance } = setup({}, true);
    advance(500);

    expect(clock.now()).toBe(1_000_500);
    expect(clock.fixedAt).toBeNull();
    expect(log.info).not.toHaveBeenCalled();
    expect(log.warn).not.toHaveBeenCalled();
  });

  it('starts at the fixed instant in test mode and keeps time flowing from there', () => {
    const { clock, log, advance } = setup({ [FIXED_NOW_ENV]: FIXED }, true);

    expect(clock.now()).toBe(FIXED_MS);
    advance(90_000);
    expect(clock.now()).toBe(FIXED_MS + 90_000);
    expect(clock.fixedAt).toBe(FIXED_MS);
    expect(log.info).toHaveBeenCalledWith(expect.stringContaining('2026-12-30T14:00:00.000Z'));
  });

  it('ignores the fixed instant with a real AI provider and warns', () => {
    const { clock, log } = setup({ [FIXED_NOW_ENV]: FIXED }, false);

    expect(clock.now()).toBe(1_000_000);
    expect(clock.fixedAt).toBeNull();
    expect(log.warn).toHaveBeenCalledWith(expect.stringContaining(FIXED_NOW_ENV));
  });

  it('refuses an unreadable fixed instant, naming it', () => {
    expect(() => setup({ [FIXED_NOW_ENV]: 'next tuesday' }, true)).toThrow(/INTERVIEW_PREP_FIXED_NOW.*next tuesday/);
  });

  it('treats an empty value as not set', () => {
    const { clock } = setup({ [FIXED_NOW_ENV]: '' }, true);

    expect(clock.fixedAt).toBeNull();
  });
});
