import type { PlanItemFile, RulesFile, WeekFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { enforcePlan, foundationMinutes, moveOffDays, nearestPracticeDay, trimIncoming, weekFlags } from './enforce.ts';

const RULES: RulesFile = { practice_days: ['mon', 'wed', 'thu', 'sat'], max_mocks_per_week: 3, foundation_floor: 25 };
let n = 0;
function item(layer: string, minutes: number, extra: Partial<PlanItemFile> = {}): PlanItemFile {
  n += 1;
  return { id: `i${n}`, title: `${layer} ${n}`, layer, also: [], kind: 'drill', minutes, reason: 'Why.', ...extra };
}
const week = (...items: PlanItemFile[]): WeekFile => ({ theme: 'Week', items });
const titles = (w: WeekFile | undefined) => w?.items.map((i) => i.title);

describe('nearestPracticeDay', () => {
  it('tries one day later, one earlier, two later, and so on, within the week', () => {
    expect(nearestPracticeDay('tue', ['mon', 'wed'])).toBe('wed');
    expect(nearestPracticeDay('sun', ['mon', 'sat'])).toBe('sat');
    expect(nearestPracticeDay('fri', ['mon', 'wed'])).toBe('wed');
  });
});

describe('moveOffDays', () => {
  it('moves items on days that are not practice days and lists the moves', () => {
    const items = [item('foundation', 30, { day: 'sun' }), item('foundation', 30, { day: 'mon' }), item('foundation', 30)];
    const result = moveOffDays(items, ['mon', 'sat']);
    expect(result.items.map((i) => i.day)).toEqual(['sat', 'mon', undefined]);
    expect(result.moved).toEqual([{ id: items[0]!.id, from: 'sun', to: 'sat' }]);
  });
});

describe('enforcePlan', () => {
  it('keeps a plan that already fits', () => {
    const weeks = [week(item('foundation', 60), item('kestrel', 60))];
    expect(enforcePlan(weeks, RULES, 300)).toEqual({ ok: true, weeks, trimmed: [] });
  });

  it('trims an over-capacity week from the end until it fits, listing each drop', () => {
    const a = item('foundation', 120);
    const b = item('northwind', 120);
    const c = item('northwind', 90);
    const result = enforcePlan([week(a, b, c)], RULES, 300);
    expect(result.ok && titles(result.weeks[0])).toEqual([a.title, b.title]);
    expect(result.ok && result.trimmed).toEqual([{ week: 1, title: c.title, why: 'over 5 h' }]);
  });

  it('skips foundation items whose removal would break the floor when trimming to capacity', () => {
    const a = item('northwind', 150);
    const b = item('northwind', 100);
    const f = item('foundation', 80);
    const result = enforcePlan([week(a, b, f)], RULES, 300);
    expect(result.ok && titles(result.weeks[0])).toEqual([a.title, f.title]);
  });

  it('drops overlay items from the end until the foundation is at the floor', () => {
    const f = item('foundation', 20);
    const a = item('northwind', 60);
    const b = item('northwind', 60);
    const c = item('kestrel', 60);
    const result = enforcePlan([week(f, a, b, c)], RULES, 600);
    expect(result.ok && titles(result.weeks[0])).toEqual([f.title, a.title]);
    expect(result.ok && result.trimmed.map((t) => t.why)).toEqual(['foundation below 25%', 'foundation below 25%']);
  });

  it('counts shared items toward the foundation', () => {
    const shared = item('northwind', 60, { also: ['foundation'] });
    const weeks = [week(shared, item('northwind', 60))];
    expect(foundationMinutes(weeks[0]!.items)).toBe(60);
    expect(enforcePlan(weeks, RULES, 300)).toMatchObject({ ok: true, trimmed: [] });
  });

  it('drops mocks beyond the weekly limit from the end', () => {
    const mocks = [1, 2, 3].map(() => item('foundation', 30, { kind: 'mock' }));
    const result = enforcePlan([week(...mocks)], { ...RULES, max_mocks_per_week: 2 }, 300);
    expect(result.ok && titles(result.weeks[0])).toEqual([mocks[0]!.title, mocks[1]!.title]);
    expect(result.ok && result.trimmed[0]!.why).toBe('more than 2 mocks');
  });

  it('moves items off non-practice days before checking time', () => {
    const result = enforcePlan([week(item('foundation', 30, { day: 'sun' }))], RULES, 300);
    expect(result.ok && result.weeks[0]!.items[0]!.day).toBe('sat');
  });

  it('refuses a draft with overlay time and no foundation time in a week', () => {
    const result = enforcePlan([week(item('foundation', 30)), week(item('northwind', 60))], RULES, 300);
    expect(result).toEqual({ ok: false, reason: "The planner's draft left week 2 without foundation time. Try again." });
  });

  it('refuses a draft with no item left', () => {
    expect(enforcePlan([week(), week()], RULES, 300)).toEqual({ ok: false, reason: "The planner's draft has no items. Try again." });
  });
});

describe('enforcePlan with per-week capacities (014)', () => {
  it('fits each week to its own capacity when capacities are given', () => {
    const weeks = [week(item('foundation', 60), item('foundation', 60)), week(item('foundation', 60), item('foundation', 60))];
    const result = enforcePlan(weeks, RULES, 300, [60, 120]);
    expect(result.ok && result.weeks.map((w) => w.items.length)).toEqual([1, 2]);
    expect(result.ok && result.trimmed.map((t) => t.why)).toEqual(['over 1 h']);
  });
});

describe('weekFlags', () => {
  it('flags over capacity, too many mocks and a foundation below the floor, without changing anything', () => {
    const items = [item('northwind', 200, { kind: 'mock' }), item('northwind', 100, { kind: 'mock' }), item('foundation', 30)];
    expect(weekFlags(items, { ...RULES, max_mocks_per_week: 1 }, 300)).toEqual([
      { kind: 'over-capacity', message: 'Over by 30 min.' },
      { kind: 'mocks', message: '2 mocks planned; the rules allow 1.' },
      { kind: 'floor', message: 'Foundation is 9% of this week; the rules keep 25%.' },
    ]);
  });
});

describe('trimIncoming (015)', () => {
  it('drops only incoming items, last first, while the week breaks a rule', () => {
    const kept = item('foundation', 60, { kind: 'mock' });
    const extra1 = item('foundation', 30, { kind: 'mock' });
    const extra2 = item('northwind', 200);
    const result = trimIncoming([kept, extra1, extra2], new Set([extra1.id, extra2.id]), { ...RULES, max_mocks_per_week: 1 }, 240);
    expect(result.items.map((i) => i.id)).toEqual([kept.id]);
    expect(result.dropped.map((d) => [d.item.id, d.why])).toEqual([[extra1.id, 'more than 1 mock'], [extra2.id, 'foundation below 25%']]);
  });

  it('leaves a week that breaks a rule only through its own items alone', () => {
    const own = item('northwind', 300);
    expect(trimIncoming([own], new Set(), RULES, 60).items).toEqual([own]);
  });

  it('drops an incoming item over the week time', () => {
    const own = item('foundation', 60);
    const extra = item('foundation', 90);
    expect(trimIncoming([own, extra], new Set([extra.id]), RULES, 120).dropped.map((d) => d.why)).toEqual(['over 2 h']);
  });
});
