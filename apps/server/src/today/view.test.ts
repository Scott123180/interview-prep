import { type HistoryEntry, ON_TRACK_SCHEDULE, type RoleSummary } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { item, planBody, roleRounds, row, TODAY, week } from '../picks/testing.ts';
import { todayView, type TodayInput } from './view.ts';

const role = (slug: string, extra: Partial<RoleSummary> = {}): RoleSummary => ({
  slug, company: slug, title: 'EM', track: 'em', stage: 'applied', levelName: null, level: { id: 'senior_em', name: 'Senior EM', status: 'confirmed' }, pending: false, next: null, lesson: null, archived: false, ...extra,
});
const entry = (id: string, extra: Partial<HistoryEntry> = {}): HistoryEntry => ({
  id, startedAt: '2026-12-21T10:00:00.000Z', endedAt: null, status: 'completed', type: { id: 'behavioral', name: 'Behavioral' }, level: { id: 'senior_em', name: 'Senior EM' }, persona: { id: 'p', name: 'P' },
  questionCount: 1, durationMs: null, report: { state: 'ready', signal: 'lean-hire' }, match: null, role: null, round: null, loop: null, planWeek: null, planItems: [], solo: null, ...extra,
});
const input = (extra: Partial<TodayInput> = {}): TodayInput => ({ library: true, today: TODAY, plan: null, roles: [], rounds: [], sessions: [], inboxNew: 0, lastCheckIn: null, ...extra });

describe('todayView', () => {
  it('counts active roles and names the next dated event', () => {
    const roles = [role('a', { next: { date: '2027-01-14', label: 'Onsite' } }), role('b', { next: { date: '2026-12-23', label: 'Screen' } }), role('c', { stage: 'closed', next: { date: '2026-12-22', label: 'X' } }), role('d', { archived: true })];
    expect(todayView(input({ roles })).roles).toEqual({ active: 2, next: { slug: 'b', company: 'b', name: 'Screen', date: '2026-12-23' } });
  });

  it('gives this week’s done of planned items (skipped left out), its minutes and today’s items', () => {
    const plan = planBody([item('i1', { status: 'done', day: 'tue' }), item('i2', { status: 'skipped' }), item('i3', { day: 'tue', layer: 'kestrel' }), item('i4', { day: 'sat' })], {
      weeks: [week(1, [item('i1', { status: 'done', day: 'tue' }), item('i2', { status: 'skipped' }), item('i3', { day: 'tue', layer: 'kestrel' }), item('i4', { day: 'sat' })], { plannedMinutes: 120 })],
    });
    expect(todayView(input({ plan })).plan).toEqual({
      week: 1, ended: false, done: 1, planned: 3, plannedMinutes: 120, availableMinutes: 300, schedule: ON_TRACK_SCHEDULE,
      items: [{ id: 'i1', title: 'Item i1', layer: 'foundation', layerName: 'Foundation', kind: 'drill', minutes: 30, status: 'done' }, { id: 'i3', title: 'Item i3', layer: 'kestrel', layerName: 'Kestrel Health', kind: 'drill', minutes: 30, status: 'todo' }],
    });
  });

  it('passes the plan’s schedule state on for the behind banner (014)', () => {
    const schedule = { ...ON_TRACK_SCHEDULE, state: 'behind' as const, label: 'Behind', headline: '3 items behind (2.5 h).' };
    expect(todayView(input({ plan: planBody([], { schedule }) })).plan?.schedule).toEqual(schedule);
  });

  it('says when the plan has no current week', () => {
    const plan = planBody([], { currentWeek: null, ended: true, weeks: [week(1, [], { current: false })] });
    expect(todayView(input({ plan })).plan).toMatchObject({ week: null, ended: true, done: 0, planned: 0, items: [] });
  });

  it('lists rounds in the next 14 days by date with the weakest readiness of the round, else of the role', () => {
    const rounds = [
      roleRounds('kestrel', [{ name: 'Screen', date: '2026-12-23', done: false }, { name: 'Later', date: '2027-01-06', done: false }]),
      roleRounds('northwind', [{ name: 'Onsite', date: '2026-12-22', done: false }, { name: 'Done', date: '2026-12-24', done: true }, { name: 'Undated', date: null, done: false }]),
    ];
    const plan = planBody([], { readiness: [row({ layer: 'kestrel', round: 'Screen', label: 'almost' }), row({ layer: 'kestrel', round: 'Screen', label: 'on-track' }), row({ layer: 'northwind', label: 'needs-work' }), row({ layer: 'northwind', round: 'Other', label: 'on-track' })] });
    const upcoming = todayView(input({ rounds, plan })).upcoming;
    expect(upcoming.map((u) => [u.company, u.name, u.days, u.readiness?.label ?? null])).toEqual([['Northwind Robotics', 'Onsite', 0, 'needs-work'], ['Kestrel Health', 'Screen', 1, 'almost']]);
    expect(todayView(input({ rounds })).upcoming[0]!.readiness).toBeNull();
  });

  it('takes the newest finished session with its signal', () => {
    const sessions = [entry('running', { status: 'active' }), entry('s2', { report: { state: 'none', signal: null } }), entry('s1')];
    expect(todayView(input({ sessions })).lastSession).toEqual({ id: 's2', startedAt: '2026-12-21T10:00:00.000Z', type: 'Behavioral', signal: null, graded: false });
    expect(todayView(input()).lastSession).toBeNull();
  });

  it('skips a solo coding attempt, which has no report to open (036)', () => {
    const solo = { problem: 'Two payments', result: 'solved', language: 'python', timeMs: 60_000, hints: 0 } as const;
    const sessions = [entry('solo-1', { solo }), entry('s1')];
    expect(todayView(input({ sessions })).lastSession?.id).toBe('s1');
  });

  it('lists active roles whose level is not confirmed, and passes the inbox count and readiness', () => {
    const roles = [role('a', { level: null }), role('b', { level: { id: 'em', name: 'EM', status: 'suggested' } }), role('c'), role('d', { level: null, stage: 'closed' })];
    const plan = planBody([], { readiness: [row()] });
    const view = todayView(input({ roles, inboxNew: 2, plan }));
    expect(view.unconfirmed).toEqual([{ slug: 'a', company: 'a' }, { slug: 'b', company: 'b' }]);
    expect(view.inbox.new).toBe(2);
    expect(view.readiness).toHaveLength(1);
  });

  it('nudges a weekly check-in while a plan runs and none happened in 7 days (D-232)', () => {
    const plan = planBody([]);
    expect(todayView(input({ plan })).coach).toEqual({ checkInDue: plan.currentWeek !== null });
    expect(todayView(input({ plan: { ...plan, currentWeek: 1 }, lastCheckIn: '2026-12-20T10:00:00.000Z' })).coach.checkInDue).toBe(false);
    expect(todayView(input({ plan: { ...plan, currentWeek: 1 }, lastCheckIn: '2026-12-10T10:00:00.000Z' })).coach.checkInDue).toBe(true);
    expect(todayView(input({ plan: { ...plan, currentWeek: 1 }, library: false })).coach.checkInDue).toBe(false);
    expect(todayView(input()).coach.checkInDue).toBe(false);
  });
});
