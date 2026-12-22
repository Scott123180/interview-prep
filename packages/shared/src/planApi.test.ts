import { describe, expect, it } from 'vitest';
import { IntakeInputSchema, ItemStatusInputSchema, PlanViewSchema, type ReadinessView, RulesInputSchema, weakestReadiness } from './planApi.ts';
import { ON_TRACK_SCHEDULE } from './schedule.ts';

const input = { tracks: ['em'], targetLevels: { em: 'senior_em' }, weeks: 4, weeklyHours: 5, days: ['mon', 'sat'], roles: [], selfRatings: {} };

describe('IntakeInputSchema', () => {
  it('refuses a role listed twice', () => {
    const issues = IntakeInputSchema.safeParse({ ...input, roles: ['acme', 'acme'] }).error?.issues;
    expect(issues?.map((i) => [i.path.join('.'), i.message])).toEqual([['roles', 'List each role once.']]);
  });

  it('treats blank optional strings as absent', () => {
    const parsed = IntakeInputSchema.parse({ ...input, currentRole: '  ', notes: '', until: '', levelToday: '' });
    expect(parsed.currentRole).toBeUndefined();
    expect(parsed.notes).toBeUndefined();
  });

  it('needs a target level for each chosen direction', () => {
    const result = IntakeInputSchema.safeParse({ ...input, tracks: ['em', 'ic'] });
    expect(result.error?.issues.map((i) => i.path.join('.'))).toEqual(['targetLevels.ic']);
  });

  it('needs exactly one of weeks and an end date', () => {
    expect(IntakeInputSchema.safeParse({ ...input, until: '2027-01-31' }).error?.issues[0]?.path).toEqual(['weeks']);
    expect(IntakeInputSchema.safeParse({ ...input, weeks: undefined, until: '2027-01-31' }).success).toBe(true);
  });

  it('refuses no direction and no day', () => {
    expect(IntakeInputSchema.safeParse({ ...input, tracks: [] }).success).toBe(false);
    expect(IntakeInputSchema.safeParse({ ...input, days: [] }).error?.issues[0]?.message).toBe('Pick at least one day.');
  });
});

describe('RulesInputSchema', () => {
  it('keeps the foundation at 25% or more', () => {
    const result = RulesInputSchema.safeParse({ practiceDays: ['mon'], maxMocksPerWeek: 2, foundationFloor: 20 });
    expect(result.error?.issues[0]?.message).toBe('Keep the foundation at 25% or more.');
  });

  it('allows 1 to 7 mocks a week and at least one day', () => {
    expect(RulesInputSchema.safeParse({ practiceDays: ['mon'], maxMocksPerWeek: 0, foundationFloor: 25 }).success).toBe(false);
    expect(RulesInputSchema.safeParse({ practiceDays: [], maxMocksPerWeek: 2, foundationFloor: 25 }).success).toBe(false);
  });
});

describe('ItemStatusInputSchema', () => {
  it('accepts the three states only', () => {
    expect(ItemStatusInputSchema.safeParse({ status: 'skipped' }).success).toBe(true);
    expect(ItemStatusInputSchema.safeParse({ status: 'later' }).success).toBe(false);
  });
});

describe('PlanViewSchema', () => {
  it('parses an empty view and a full one', () => {
    const planner = { provider: 'fake', model: 'fake', effort: 'high' };
    expect(PlanViewSchema.parse({ library: true, file: null, issue: null, today: '2026-12-22', planner, plan: null, changes: [], changeIssues: [] }).plan).toBeNull();
    const item = { id: 'i1', title: 'Mock', layer: 'foundation', also: [], kind: 'mock', minutes: 30, day: 'mon', category: 'behavioral', categoryName: 'Behavioral', question: null, questionTitle: null, collection: null, round: null, condition: null, reason: 'Why', status: 'todo', doneBy: null, session: null };
    const week = { number: 1, start: '2026-12-21', end: '2026-12-27', theme: 'Start', plannedMinutes: 30, availableMinutes: 300, foundationMinutes: 30, current: true, flags: [], items: [item] };
    const plan = {
      start: '2026-12-21', end: '2026-12-27', weeklyMinutes: 300, currentWeek: 1, ended: false, generatedAt: '2026-12-21T09:00:00.000Z', generatedWith: planner,
      note: { at: '2026-12-21T09:00:00.000Z', text: 'Hi' }, rules: { practiceDays: ['mon'], maxMocksPerWeek: 3, foundationFloor: 25 },
      layers: [{ id: 'foundation', kind: 'foundation', name: 'Foundation', title: null, summary: 'Core', share: 100, next: null, roleState: null }],
      weeks: [week], readiness: [], notInPlan: [], schedule: ON_TRACK_SCHEDULE,
    };
    const change = { key: 'plan:p1', id: 'p1', at: '2026-12-21T09:00:00.000Z', source: 'generation', summary: 'Built', reason: null, details: [], undoneAt: null };
    expect(PlanViewSchema.parse({ library: true, file: '/x/plan.yaml', issue: null, today: '2026-12-22', planner, plan, changes: [change], changeIssues: [] }).plan?.weeks).toHaveLength(1);
  });
});

describe('weakestReadiness', () => {
  const row = (label: ReadinessView['label']) => ({ label }) as ReadinessView;

  it('picks needs work, then almost there, then not measured yet, then on track', () => {
    expect(weakestReadiness([row('on-track'), row('almost'), row('not-measured')])?.label).toBe('almost');
    expect(weakestReadiness([row('on-track'), row('not-measured')])?.label).toBe('not-measured');
    expect(weakestReadiness([row('almost'), row('needs-work')])?.label).toBe('needs-work');
    expect(weakestReadiness([row('on-track')])?.label).toBe('on-track');
  });

  it('is null without rows', () => {
    expect(weakestReadiness([])).toBeNull();
  });
});
