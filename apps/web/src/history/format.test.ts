import { describe, expect, it } from 'vitest';
import { dayLabel, durationLabel, reportLabel, shortDay, statusLabel } from './format.ts';

describe('History labels', () => {
  it('formats days as weekday, month and day, or month and day', () => {
    const iso = new Date(2026, 11, 9, 16, 0).toISOString();
    expect(dayLabel(iso)).toBe('Wed, Dec 9');
    expect(shortDay(iso)).toBe('Dec 9');
  });

  it('rounds durations to whole minutes, at least one', () => {
    expect(durationLabel(27 * 60_000 + 29_000)).toBe('27 min');
    expect(durationLabel(10_000)).toBe('1 min');
  });

  it('names the report state', () => {
    expect(reportLabel({ state: 'ready', signal: 'lean-hire' })).toBe('Lean hire');
    expect(reportLabel({ state: 'none', signal: null })).toBe('Not graded');
    expect(reportLabel({ state: 'invalid', signal: null })).toBe('Report unreadable');
  });

  it('shows the duration of an ended session and the status otherwise', () => {
    expect(statusLabel({ status: 'completed', durationMs: 120_000 })).toBe('2 min');
    expect(statusLabel({ status: 'active', durationMs: null })).toBe('In progress');
    expect(statusLabel({ status: 'interrupted', durationMs: null })).toBe('Interrupted');
  });
});
