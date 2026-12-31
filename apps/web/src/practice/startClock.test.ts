import { describe, expect, it } from 'vitest';
import { MAX_START_MS } from '@interview-prep/shared';
import { markStart, NEW_CLOCK, setReady, startMs } from './startClock.ts';

describe('time to start clock (026, D-444)', () => {
  it('has no value before the answer starts', () => {
    expect(startMs(setReady(NEW_CLOCK, true, 1_000))).toBeUndefined();
  });

  it('counts the ready time up to the start', () => {
    const clock = markStart(setReady(NEW_CLOCK, true, 1_000), 7_000);
    expect(startMs(clock)).toBe(6_000);
  });

  it('leaves out the time while not ready (paused, or the interviewer speaking)', () => {
    let clock = setReady(NEW_CLOCK, true, 0);
    clock = setReady(clock, false, 2_000);
    clock = setReady(clock, true, 10_000);
    clock = markStart(clock, 13_000);
    expect(startMs(clock)).toBe(5_000);
  });

  it('is 0 when the answer starts before the question was fully delivered', () => {
    expect(startMs(markStart(NEW_CLOCK, 500))).toBe(0);
  });

  it('keeps the first start', () => {
    const clock = markStart(markStart(setReady(NEW_CLOCK, true, 0), 3_000), 9_000);
    expect(startMs(clock)).toBe(3_000);
  });

  it('accepts a start in the past, as hands free reports the first heard word after transcribing', () => {
    let clock = setReady(NEW_CLOCK, true, 0);
    clock = setReady(clock, false, 4_000);
    clock = setReady(clock, true, 6_000);
    clock = markStart(clock, 3_000);
    expect(startMs(clock)).toBe(3_000);
  });

  it('ignores repeated ready or not-ready reports', () => {
    let clock = setReady(NEW_CLOCK, true, 0);
    clock = setReady(clock, true, 5_000);
    clock = setReady(clock, false, 8_000);
    clock = setReady(clock, false, 9_000);
    expect(startMs(markStart(clock, 20_000))).toBe(8_000);
  });

  it('caps a very long wait at the most the server accepts', () => {
    expect(startMs(markStart(setReady(NEW_CLOCK, true, 0), MAX_START_MS + 60_000))).toBe(MAX_START_MS);
  });
});
