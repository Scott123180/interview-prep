import type { PlanFile } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { addTime, narrow, pause, trim, weekMove, weekTrim } from './options.ts';
import { idsByWeek, planItem, planWith, replanContext } from './testing.ts';

/*
 * Today is Tue Dec 29, week 2 of 3 (weeks start Dec 21, Dec 28, Jan 4). 4 h a week, practice
 * Mon/Wed/Sat, so this week has two practice days (2.6 h) left. Kestrel's screen is Thu Dec 31 (the
 * nearest round: k1 is must-do); Northwind's onsite is Jan 14. Week 1's f1, k1 and n1 were missed.
 */
const TODAY = '2026-12-29';
const BEHIND: PlanFile = planWith(
  [
    [planItem('f1', { day: 'mon', minutes: 60 }), planItem('k1', { layer: 'kestrel', round: 'Screen', kind: 'mock', day: 'wed', minutes: 30 }), planItem('n1', { layer: 'northwind', kind: 'story', day: 'sat', minutes: 45 })],
    [planItem('d1', { day: 'mon', minutes: 60, status: 'done' }), planItem('f2', { kind: 'review', day: 'wed', minutes: 30 }), planItem('n2', { layer: 'northwind', round: 'Onsite', kind: 'mock', day: 'sat', minutes: 60 }), planItem('k2', { layer: 'kestrel', kind: 'research-later', minutes: 30 })],
    [planItem('f3', { day: 'mon', minutes: 60 }), planItem('n3', { layer: 'northwind', round: 'Onsite', also: ['foundation'], kind: 'mock', day: 'sat', minutes: 120 }), planItem('f4', { kind: 'story', day: 'wed', minutes: 45 })],
  ],
  {
    weekly_minutes: 240,
    rules: { practice_days: ['mon', 'wed', 'sat'], max_mocks_per_week: 3, foundation_floor: 25 },
    layers: [
      { id: 'foundation', summary: 'Core.', rounds: [] },
      { id: 'northwind', summary: 'Design.', rounds: [{ name: 'Onsite', date: '2027-01-14' }] },
      { id: 'kestrel', summary: 'Pitch.', rounds: [{ name: 'Screen', date: '2026-12-31' }] },
    ],
  },
);
const ctx = replanContext(BEHIND, TODAY);

describe('trim', () => {
  it('keeps must-do items, places the rest by value and drops what has no room', () => {
    const proposal = trim(ctx);
    expect(idsByWeek(proposal.plan)).toEqual([[], ['k1', 'n1', 'd1', 'n2'], ['f1', 'f3', 'n3']]);
    expect(proposal.kept).toEqual(['k1']);
    expect(proposal.summary).toBe('Keep 1 must-do item, drop 3 lower-impact ones. Still 4 h/week.');
    expect(proposal.notes.get('k2')).toBe('research can wait');
    expect(proposal.notes.get('f2')).toBe('lowest impact on your readiness');
    expect(proposal.notes.get('k1')).toBe("must-do for Kestrel's Screen (Dec 31)");
    expect(proposal.notes.get('f1')).toBe('missed; moved to free time');
  });

  it('says a category already on track when that is why an item goes', () => {
    const onTrack = replanContext(BEHIND, TODAY, { readiness: [{ layer: 'foundation', round: null, category: 'behavioral', label: 'on-track' }] });
    expect(trim({ ...onTrack, plan: { ...BEHIND, weeks: BEHIND.weeks.map((w) => ({ ...w, items: w.items.map((i) => (i.id === 'f2' ? { ...i, category: 'behavioral' } : i)) })) } }).notes.get('f2')).toBe('Behavioral is already on track');
  });

  it('marks a dropped item of an earlier week skipped instead of removing it', () => {
    const plan = planWith([[planItem('a', { kind: 'review', day: 'mon', minutes: 60 })], [planItem('b', { kind: 'mock', day: 'sat', minutes: 180 })]], { rules: BEHIND.rules });
    const proposal = trim(replanContext(plan, '2026-12-30'));
    expect(idsByWeek(proposal.plan)).toEqual([['a'], ['b']]);
    expect(proposal.plan.weeks[0]!.items[0]!.status).toBe('skipped');
    expect(proposal.summary).toBe('Drop 1 lower-impact item. Still 5 h/week.');
  });

  it('says so when everything left fits', () => {
    expect(trim(replanContext(planWith([[planItem('a', { day: 'sat' })]], { rules: BEHIND.rules }), TODAY.replace('29', '22'))).summary).toBe('Nothing to drop: everything left fits.');
  });
});

describe('addTime', () => {
  it('adds the smallest half-hour step that fits everything to this week and the next', () => {
    const proposal = addTime(ctx, { extraHours: 2, weeks: 2 });
    expect(proposal.plan.weeks.map((w) => w.extra_minutes)).toEqual([undefined, 60, 60]);
    expect(proposal.summary).toBe('+1 h/week for 2 weeks. Keeps everything.');
    expect(proposal.warnings).toEqual([]);
    expect(idsByWeek(proposal.plan).flat().sort()).toEqual(['d1', 'f1', 'f2', 'f3', 'f4', 'k1', 'k2', 'n1', 'n2', 'n3']);
  });

  it('uses the maximum and lists what still does not fit', () => {
    const proposal = addTime(ctx, { extraHours: 0.5, weeks: 2 });
    expect(proposal.plan.weeks.map((w) => w.extra_minutes)).toEqual([undefined, 30, 30]);
    expect(proposal.summary).toBe("+0.5 h/week for 2 weeks. 1 item still doesn't fit.");
    expect(proposal.warnings).toEqual(["Still doesn't fit: Item f4 (week 3)."]);
  });

  it('adds nothing when everything already fits', () => {
    const proposal = addTime(replanContext(planWith([[planItem('a', { day: 'sat' })]]), '2026-12-22'), {});
    expect(proposal.plan.weeks[0]!.extra_minutes).toBeUndefined();
    expect(proposal.summary).toBe('Everything fits without extra time.');
  });
});

describe('narrow', () => {
  it('sets aside the role with the furthest round by default and keeps shared items', () => {
    const proposal = narrow(ctx, {})!;
    expect(proposal.input.role).toBe('northwind');
    expect(idsByWeek(proposal.plan)).toEqual([['n1'], ['f1', 'k1', 'd1', 'f2', 'k2'], ['f3', 'n3', 'f4']]);
    expect(proposal.plan.weeks[0]!.items[0]!.status).toBe('skipped');
    expect(proposal.summary).toBe('Foundation and Kestrel only; Northwind is set aside.');
    expect(proposal.notes.get('n2')).toBe('Northwind is set aside');
  });

  it('keeps a set-aside role’s items before its round in the next 14 days', () => {
    const proposal = narrow(ctx, { role: 'kestrel' })!;
    expect(idsByWeek(proposal.plan).flat()).toContain('k1');
    expect(idsByWeek(proposal.plan).flat()).not.toContain('k2');
    expect(proposal.summary).toBe('Foundation and Northwind only; Kestrel keeps 1 item before its Screen.');
  });

  it('is not offered without a role in the plan', () => {
    expect(narrow(replanContext(planWith([[planItem('a')]], { layers: [{ id: 'foundation', summary: 'Core.', rounds: [] }] }), '2026-12-22'), {})).toBeNull();
  });
});

describe('pause', () => {
  it('moves soft items a week later, keeps interview-tied ones, and adds a week', () => {
    const proposal = pause(ctx);
    expect(idsByWeek(proposal.plan)).toEqual([[], ['k1', 'd1', 'n2'], ['f1', 'n1', 'f2', 'k2', 'n3'], ['f3', 'f4']]);
    expect(proposal.plan.weeks[3]!.theme).toBe('Extra week');
    expect(proposal.summary).toBe('Move 6 items a week later; 3 tied to interviews stay. The plan ends Jan 17.');
    expect(proposal.notes.get('f3')).toBe('paused a week');
  });

  it('keeps 12 weeks at most, leaving the last week’s items in it', () => {
    const weeks = Array.from({ length: 12 }, (_, i) => (i === 11 ? [planItem('last', { day: 'mon' })] : []));
    const proposal = pause(replanContext(planWith(weeks), '2026-12-22'));
    expect(proposal.plan.weeks).toHaveLength(12);
    expect(idsByWeek(proposal.plan)[11]).toEqual(['last']);
  });
});

describe('week options (Fit to N h)', () => {
  // Monday Dec 28, week 2: 5 h planned against 4 h.
  const OVER = planWith(
    [
      [],
      [planItem('a', { kind: 'drill', day: 'mon', minutes: 120 }), planItem('b', { kind: 'review', day: 'wed', minutes: 60 }), planItem('c', { layer: 'northwind', kind: 'story', day: 'sat', minutes: 60 }), planItem('d', { layer: 'kestrel', kind: 'research-later', minutes: 60 })],
      [planItem('e', { day: 'mon', minutes: 60 })],
    ],
    { weekly_minutes: 240, rules: BEHIND.rules, layers: BEHIND.layers },
  );
  const week = replanContext(OVER, '2026-12-28');

  it('trims the week by dropping its lowest-value items', () => {
    const proposal = weekTrim(week, 2);
    expect(idsByWeek(proposal.plan)).toEqual([[], ['a', 'b', 'c'], ['e']]);
    expect(proposal.summary).toBe('Drop 1 item to fit 4 h.');
    expect(proposal.notes.get('d')).toBe('research can wait');
  });

  it('moves the week’s lowest-value items to later weeks with room', () => {
    const proposal = weekMove(week, 2);
    expect(idsByWeek(proposal.plan)).toEqual([[], ['a', 'b', 'c'], ['d', 'e']]);
    expect(proposal.summary).toBe('Move 1 item to later weeks.');
    expect(proposal.notes.get('d')).toBe('no room in week 2');
  });

  it('never drops or moves a must-do item of the nearest round, even of low value', () => {
    const must = planItem('k', { layer: 'kestrel', round: 'Screen', kind: 'review', day: 'wed', minutes: 250 });
    const plan = { ...OVER, weeks: [OVER.weeks[0]!, { theme: 'Busy', items: [...OVER.weeks[1]!.items, must] }, OVER.weeks[2]!] };
    const trimmed = weekTrim(replanContext(plan, '2026-12-28'), 2);
    expect(idsByWeek(trimmed.plan)[1]).toEqual(['k']);
    expect(trimmed.kept).toEqual(['k']);
    expect(idsByWeek(weekMove(replanContext(plan, '2026-12-28'), 2).plan)[1]).toContain('k');
  });

  it('warns when the later weeks have no room either', () => {
    const full = { ...OVER, weeks: [OVER.weeks[0]!, OVER.weeks[1]!, { theme: 'Full', items: [planItem('e', { day: 'mon', minutes: 240 })] }] };
    const proposal = weekMove(replanContext(full, '2026-12-28'), 2);
    expect(idsByWeek(proposal.plan)[1]).toContain('d');
    expect(proposal.warnings).toEqual(["Still doesn't fit: Item d (week 2)."]);
  });
});
