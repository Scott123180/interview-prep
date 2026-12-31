import { describe, expect, it } from 'vitest';
import { groupByWeek, weekLabel, weekStart } from './weeks.ts';

// Monday 21 December 2026, 10:00 local time.
const NOW = new Date(2026, 11, 21, 10, 0);
const at = (y: number, m: number, d: number, h = 12) => ({ startedAt: new Date(y, m - 1, d, h).toISOString() });

describe('weekStart', () => {
  it('is Monday 00:00 local time, also for a Sunday', () => {
    expect(weekStart(new Date(2026, 11, 27, 23, 59))).toEqual(new Date(2026, 11, 21));
    expect(weekStart(new Date(2026, 11, 21, 0, 0))).toEqual(new Date(2026, 11, 21));
    expect(weekStart(new Date(2026, 11, 20, 23, 0))).toEqual(new Date(2026, 11, 14));
  });
});

describe('weekLabel', () => {
  it('says this week, last week, then the Monday’s date, with the year when it is not this year', () => {
    expect(weekLabel(new Date(2026, 11, 21), NOW)).toBe('This week');
    expect(weekLabel(new Date(2026, 11, 14), NOW)).toBe('Last week');
    expect(weekLabel(new Date(2026, 10, 30), NOW)).toBe('Week of Nov 30');
    expect(weekLabel(new Date(2025, 11, 29), NOW)).toBe('Week of Dec 29, 2025');
  });
});

describe('groupByWeek', () => {
  it('groups sessions under their week, keeping the given (newest first) order', () => {
    const sessions = [at(2026, 12, 21), at(2026, 12, 15), at(2026, 12, 14), at(2026, 12, 2)];

    const groups = groupByWeek(sessions, NOW);

    expect(groups.map((g) => [g.label, g.sessions.length])).toEqual([
      ['This week', 1],
      ['Last week', 2],
      ['Week of Nov 30', 1],
    ]);
  });

  it('gives no groups for no sessions', () => {
    expect(groupByWeek([], NOW)).toEqual([]);
  });
});

describe('groupByWeek with a plan (030)', () => {
  const plan = { start: '2026-12-14', weeks: 4 };
  const rec = (y: number, m: number, d: number, planWeek: number | null) => ({ ...at(y, m, d), planWeek });

  it('heads a plan week with its calendar heading and the plan week number', () => {
    const groups = groupByWeek([rec(2026, 12, 21, 2), rec(2026, 12, 16, 1), rec(2026, 12, 15, 1), rec(2026, 12, 2, null)], NOW, plan);
    expect(groups.map((g) => [g.label, g.sessions.length])).toEqual([
      ['This week · plan week 2', 1],
      ['Last week · plan week 1', 2],
      ['Week of Nov 30', 1],
    ]);
  });

  it('starts a plan week on the plan’s start day', () => {
    const [group] = groupByWeek([rec(2026, 12, 23, 1)], NOW, { start: '2026-12-23', weeks: 2 });
    expect(group!.start).toEqual(new Date(2026, 11, 23));
  });

  it('keeps calendar weeks without a plan', () => {
    expect(groupByWeek([rec(2026, 12, 21, 2)], NOW, null).map((g) => g.label)).toEqual(['This week']);
  });
});
