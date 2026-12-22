import { describe, expect, it } from 'vitest';
import {
  addDays,
  ChangeLineSchema,
  daysBetween,
  IntakeFileSchema,
  mondayOf,
  planFileProblem,
  PlanFileSchema,
  UndoLineSchema,
  weekdayOf,
  weekOf,
  weekRange,
  weeksForHorizon,
  PlanItemFileSchema,
} from './plan.ts';

const intake = {
  tracks: ['em', 'ic'],
  target_levels: { em: 'senior_em', ic: 'staff' },
  weeks: 4,
  weekly_hours: 5,
  days: ['mon', 'wed', 'thu', 'sat'],
  roles: ['northwind'],
  self_ratings: { behavioral: 4 },
};

const item = { id: 'i1', title: 'Baseline mock', layer: 'foundation', kind: 'mock', minutes: 35, reason: 'Measure first.' };
const plan = {
  start: '2026-12-21',
  weekly_minutes: 300,
  rules: { practice_days: ['mon', 'sat'], max_mocks_per_week: 3, foundation_floor: 25 },
  generated: '2026-12-21T09:00:00.000Z',
  generated_with: { provider: 'fake', model: 'fake', effort: 'high' },
  note: 'Start with a baseline.',
  layers: [{ id: 'foundation', summary: 'Core stories.' }, { id: 'northwind', summary: 'Design.', rounds: [{ name: 'Onsite', date: '2027-01-14' }] }],
  weeks: [{ theme: 'Baseline', items: [item, { ...item, id: 'i2', layer: 'northwind', also: ['foundation'], round: 'Onsite' }] }],
  readiness: [{ layer: 'northwind', round: 'Onsite', category: 'behavioral', target: 3.5 }],
};

describe('plan dates', () => {
  it('finds the Monday of any day of its week', () => {
    expect(mondayOf('2026-12-21')).toBe('2026-12-21');
    expect(mondayOf('2026-12-27')).toBe('2026-12-21');
    expect(mondayOf('2026-12-28')).toBe('2026-12-28');
  });

  it('adds days across months and counts days between two days', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(daysBetween('2026-12-21', '2027-01-04')).toBe(14);
  });

  it('names weekdays and numbers weeks from the start', () => {
    expect(weekdayOf('2026-12-26')).toBe('sat');
    expect(weekOf('2026-12-21', '2026-12-27')).toBe(1);
    expect(weekOf('2026-12-21', '2027-01-14')).toBe(4);
    expect(weekOf('2026-12-21', '2026-12-20')).toBe(0);
  });

  it('gives the first and last day of a plan week', () => {
    expect(weekRange('2026-12-21', 2)).toEqual({ start: '2026-12-28', end: '2027-01-03' });
  });

  it('turns a horizon into a number of weeks, or null when outside 1-12', () => {
    expect(weeksForHorizon({ weeks: 4 }, '2026-12-21')).toBe(4);
    expect(weeksForHorizon({ until: '2027-01-14' }, '2026-12-21')).toBe(4);
    expect(weeksForHorizon({ until: '2026-12-21' }, '2026-12-21')).toBe(1);
    expect(weeksForHorizon({ until: '2027-06-01' }, '2026-12-21')).toBeNull();
  });
});

describe('IntakeFileSchema', () => {
  it('reads a complete intake', () => {
    expect(IntakeFileSchema.parse(intake).days).toEqual(['mon', 'wed', 'thu', 'sat']);
  });

  it('needs exactly one of weeks and until', () => {
    const both = IntakeFileSchema.safeParse({ ...intake, until: '2027-01-31' });
    expect(both.success).toBe(false);
    const none = IntakeFileSchema.safeParse({ ...intake, weeks: undefined });
    expect(none.error?.issues[0]?.path).toEqual(['weeks']);
  });

  it('refuses hours outside 1-40 or not in half hours, and an empty day list', () => {
    expect(IntakeFileSchema.safeParse({ ...intake, weekly_hours: 41 }).error?.issues[0]?.path).toEqual(['weekly_hours']);
    expect(IntakeFileSchema.safeParse({ ...intake, weekly_hours: 2.3 }).success).toBe(false);
    expect(IntakeFileSchema.safeParse({ ...intake, days: [] }).error?.issues[0]?.path).toEqual(['days']);
  });

  it('refuses self-ratings outside 1-5', () => {
    expect(IntakeFileSchema.safeParse({ ...intake, self_ratings: { coding: 6 } }).error?.issues[0]?.path).toEqual(['self_ratings', 'coding']);
  });
});

describe('PlanFileSchema', () => {
  it('reads a plan with defaults for also and rounds', () => {
    const parsed = PlanFileSchema.parse(plan);
    expect(parsed.layers[0]?.rounds).toEqual([]);
    expect(parsed.weeks[0]?.items[0]?.also).toEqual([]);
  });

  it('refuses minutes outside 5-240 and a floor below 25, naming the field', () => {
    const bad = { ...plan, weeks: [{ theme: 'x', items: [{ ...item, minutes: 300 }] }] };
    expect(PlanFileSchema.safeParse(bad).error?.issues[0]?.path).toEqual(['weeks', 0, 'items', 0, 'minutes']);
    const low = { ...plan, rules: { ...plan.rules, foundation_floor: 20 } };
    expect(PlanFileSchema.safeParse(low).error?.issues[0]?.path).toEqual(['rules', 'foundation_floor']);
  });

  it('reports a start that is not a Monday, unknown layers and repeated ids', () => {
    expect(planFileProblem(PlanFileSchema.parse({ ...plan, start: '2026-12-22' }))).toEqual({ field: 'start', message: 'Use the Monday the plan starts on.' });
    const unknown = { ...plan, weeks: [{ theme: 'x', items: [{ ...item, layer: 'ghost' }] }] };
    expect(planFileProblem(PlanFileSchema.parse(unknown))?.field).toBe('weeks.0.items.0.layer');
    const twice = { ...plan, weeks: [{ theme: 'x', items: [item, item] }] };
    expect(planFileProblem(PlanFileSchema.parse(twice))?.field).toBe('weeks.0.items.1.id');
    expect(planFileProblem(PlanFileSchema.parse(plan))).toBeNull();
  });
});

describe('change lines', () => {
  it('reads a change line and an undo line', () => {
    const line = { id: 'p1', at: '2026-12-21T09:00:00.000Z', source: 'generation', summary: 'Built', before: { plan: null }, after: { generated: '2026-12-21T09:00:00.000Z' } };
    expect(ChangeLineSchema.parse(line).source).toBe('generation');
    expect(UndoLineSchema.parse({ id: 'p2', at: '2026-12-21T09:05:00.000Z', undo: 'p1' }).undo).toBe('p1');
  });

  it('refuses an unknown source', () => {
    expect(ChangeLineSchema.safeParse({ id: 'p1', at: '2026-12-21T09:00:00.000Z', source: 'magic', summary: 'x', before: {}, after: {} }).success).toBe(false);
  });
});

describe('time text', () => {
  it('reads minutes as minutes, hours, or both', async () => {
    const { durationText, hoursText } = await import('./plan.ts');
    expect([durationText(45), durationText(60), durationText(90)]).toEqual(['45 min', '1 h', '1 h 30 min']);
    expect([hoursText(300), hoursText(270), hoursText(20)]).toEqual(['5 h', '4.5 h', '0.3 h']);
  });
});

describe('re-plan additions (014)', () => {
  it('reads extra minutes on a week and the rolled mark on an item, and gives the week capacity', async () => {
    const { weekCapacity } = await import('./plan.ts');
    const parsed = PlanFileSchema.parse({ ...plan, weeks: [{ theme: 'x', extra_minutes: 120, items: [{ ...item, rolled: true }] }] });
    expect(parsed.weeks[0]?.items[0]?.rolled).toBe(true);
    expect(weekCapacity(parsed, 0)).toBe(420);
    expect(weekCapacity(PlanFileSchema.parse(plan), 0)).toBe(300);
  });

  it('refuses extra minutes outside -2,400 to 1,200', () => {
    const bad = { ...plan, weeks: [{ theme: 'x', extra_minutes: 1500, items: [] }] };
    expect(PlanFileSchema.safeParse(bad).error?.issues[0]?.path).toEqual(['weeks', 0, 'extra_minutes']);
    expect(PlanFileSchema.safeParse({ ...plan, weeks: [{ theme: 'x', extra_minutes: -2500, items: [] }] }).success).toBe(false);
  });

  it('reads fewer minutes for one week (015, D-222) but not below no time', async () => {
    const { planFileProblem, weekCapacity } = await import('./plan.ts');
    const fewer = PlanFileSchema.parse({ ...plan, weeks: [{ theme: 'x', extra_minutes: -120, items: [] }] });
    expect(weekCapacity(fewer, 0)).toBe(180);
    expect(planFileProblem(fewer)).toBeNull();
    const below = PlanFileSchema.parse({ ...plan, weeks: [{ theme: 'x', extra_minutes: -400, items: [] }] });
    expect(planFileProblem(below)).toEqual({ field: 'weeks.0.extra_minutes', message: "A week's time must be 0 or more." });
  });

  it('reads a coach line (015)', () => {
    const line = { id: 'p4', at: '2026-12-21T09:00:00.000Z', source: 'coach', summary: 'Coach: lighter week', before: { plan: null }, after: { generated: '2026-12-21T09:00:00.000Z' } };
    expect(ChangeLineSchema.parse(line).source).toBe('coach');
  });

  it('reads a re-plan line with its details', () => {
    const line = { id: 'p3', at: '2026-12-21T09:00:00.000Z', source: 're-plan', summary: 'Re-plan', before: { plan: null }, after: { generated: '2026-12-21T09:00:00.000Z' }, details: ['Dropped “x”'] };
    expect(ChangeLineSchema.parse(line).details).toEqual(['Dropped “x”']);
  });

  it('reads a rebuild proposal and refuses a bad basis', async () => {
    const { ProposalFileSchema } = await import('./plan.ts');
    const proposal = { option: 'rebuild', basis: '0123456789abcdef', made: '2026-12-22T10:00:00.000Z', ai: { provider: 'fake', model: 'x', effort: 'high' }, plan, notes: { i1: 'Why.' }, warnings: [] };
    expect(ProposalFileSchema.parse(proposal).notes).toEqual({ i1: 'Why.' });
    expect(ProposalFileSchema.safeParse({ ...proposal, basis: 'xyz' }).error?.issues[0]?.path).toEqual(['basis']);
  });
});

describe('story plan items (019, D-310)', () => {
  it('takes an optional story slug', () => {
    const item = { id: 'i1', title: 'Rehearse the outage story', layer: 'foundation', kind: 'story', minutes: 20, reason: 'Gap.' };
    expect(PlanItemFileSchema.parse({ ...item, story: 'on-call' }).story).toBe('on-call');
    expect(PlanItemFileSchema.parse(item).story).toBeUndefined();
    expect(PlanItemFileSchema.safeParse({ ...item, story: 'Bad Slug' }).success).toBe(false);
  });
});
