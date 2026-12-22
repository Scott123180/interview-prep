import { type CatchUpView, type IntakeView, type OptionView, REPLAN_LABELS, type ReplanOption, type ReplanPreview, type ItemView, ON_TRACK_SCHEDULE, type PlanBody, type PlanView, type RoleSummary, type Scale, type ScheduleView, type TaxonomyWithCounts, type WeekView } from '@interview-prep/shared';

/** Test-only data for the plan screens. */

export const PLANNER = { provider: 'fake' as const, model: 'fake-model', effort: 'high' as const };

export const TAXONOMY: TaxonomyWithCounts = {
  total: 2,
  categories: [
    { id: 'behavioral', name: 'Behavioral', questionCount: 2, subcategories: [] },
    { id: 'system-design', name: 'System design', questionCount: 0, subcategories: [] },
  ],
};

export const SCALE: Scale = {
  tracks: {
    em: { name: 'Engineering manager', levels: [{ id: 'em', name: 'EM', summary: 'One team.' }, { id: 'senior_em', name: 'Senior EM', summary: 'Several teams.' }] },
    ic: { name: 'Individual contributor', levels: [{ id: 'senior', name: 'Senior SWE', summary: 'Features.' }, { id: 'staff', name: 'Staff SWE', summary: 'Many teams.' }] },
  },
};

export function roleSummary(overrides: Partial<RoleSummary> = {}): RoleSummary {
  return { slug: 'northwind', company: 'Northwind Robotics', title: 'Senior EM', track: 'em', stage: 'interviewing', levelName: null, level: null, pending: false, next: { date: '2027-01-14', label: 'Onsite' }, lesson: null, archived: false, ...overrides };
}

export function intakeView(overrides: Partial<IntakeView> = {}): IntakeView {
  return { library: true, file: '/lib/plans/main/intake.yaml', intake: null, issue: null, hasPlan: false, planner: PLANNER, ...overrides };
}

export function item(id: string, overrides: Partial<ItemView> = {}): ItemView {
  return {
    id, title: `Item ${id}`, layer: 'foundation', also: [], kind: 'drill', minutes: 30, day: null, category: 'behavioral', categoryName: 'Behavioral',
    question: null, questionTitle: null, collection: null, round: null, condition: null, reason: 'Because.', status: 'todo', doneBy: null, session: null, ...overrides,
  };
}

export function week(number: number, items: ItemView[], overrides: Partial<WeekView> = {}): WeekView {
  const start = number === 1 ? '2026-12-21' : '2026-12-28';
  const end = number === 1 ? '2026-12-27' : '2027-01-03';
  const planned = items.reduce((s, i) => s + i.minutes, 0);
  return { number, start, end, theme: `Theme ${number}`, plannedMinutes: planned, availableMinutes: 300, foundationMinutes: planned, current: number === 1, flags: [], items, ...overrides };
}

export function planBody(overrides: Partial<PlanBody> = {}): PlanBody {
  return {
    start: '2026-12-21', end: '2027-01-03', weeklyMinutes: 300, currentWeek: 1, ended: false, generatedAt: '2026-12-21T09:00:00.000Z', generatedWith: PLANNER,
    note: { at: '2026-12-21T09:00:00.000Z', text: 'Northwind first.' },
    rules: { practiceDays: ['mon', 'wed', 'sat'], maxMocksPerWeek: 3, foundationFloor: 25 },
    layers: [
      { id: 'foundation', kind: 'foundation', name: 'Foundation', title: null, summary: 'Core stories.', share: 40, next: null, roleState: null },
      { id: 'northwind', kind: 'role', name: 'Northwind Robotics', title: 'Senior EM', summary: 'Design and values.', share: 60, next: { name: 'Onsite', date: '2027-01-14' }, roleState: 'active' },
    ],
    weeks: [
      week(1, [item('i1', { kind: 'mock', question: 'q1', questionTitle: 'Leading an incident', title: 'Baseline mock' }), item('i2', { layer: 'northwind', title: 'Northwind design mock', kind: 'mock', category: 'system-design', categoryName: 'System design', round: 'Onsite', day: 'sat', also: ['foundation'] })]),
      week(2, [item('i3', { title: 'Write stories', kind: 'story', category: null, categoryName: null })]),
    ],
    readiness: [{ layer: 'northwind', layerName: 'Northwind Robotics', round: 'Onsite', category: 'behavioral', categoryName: 'Behavioral', target: 3.5, mean: 3.2, sessions: 2, label: 'almost' }],
    notInPlan: [],
    schedule: ON_TRACK_SCHEDULE,
    ...overrides,
  };
}

export function planView(overrides: Partial<PlanView> = {}): PlanView {
  return {
    library: true, file: '/lib/plans/main/plan.yaml', issue: null, today: '2026-12-22', planner: PLANNER, plan: planBody(),
    changes: [{ key: 'plan:p1', id: 'p1', at: '2026-12-21T09:00:00.000Z', source: 'generation', summary: 'Built your plan: 2 weeks, foundation + 1 role overlay', reason: 'Northwind first.', details: [], undoneAt: null }],
    changeIssues: [],
    ...overrides,
  };
}

/** A plan that is behind (014): two missed items and a round in nine days. */
export const BEHIND: ScheduleView = {
  state: 'behind', label: 'Behind', headline: '2 items behind (1.5 h).', reasons: ['2 items missed (1.5 h) over 2 weeks.', "Northwind Robotics's Onsite is in 9 days."],
  missed: { items: 2, minutes: 90, weeks: 2 }, rounds: [],
};

export function preview(option: ReplanOption, extra: Partial<ReplanPreview> = {}): ReplanPreview {
  return {
    option, label: REPLAN_LABELS[option], summary: `${REPLAN_LABELS[option]} summary.`, basis: '0123456789abcdef', input: { option },
    changes: [], weeks: [{ number: 2, plannedBefore: 330, plannedAfter: 270, availableBefore: 300, availableAfter: 300 }], readiness: [], warnings: [], ...extra,
  };
}

export const TRIM = preview('trim', {
  summary: 'Keep 1 must-do item, drop 1 lower-impact one. Still 5 h/week.',
  changes: [
    { kind: 'drop', id: 'i4', title: 'Read the blog', layerName: 'Kestrel Health', fromWeek: 2, toWeek: null, reason: 'research can wait' },
    { kind: 'keep', id: 'i2', title: 'Pitch run', layerName: 'Kestrel Health', fromWeek: 2, toWeek: 2, reason: "must-do for Kestrel Health's Screen (Dec 31)" },
    { kind: 'move', id: 'i3', title: 'Estimates drill', layerName: 'Foundation', fromWeek: 2, toWeek: 3, reason: 'no room in week 2' },
  ],
  readiness: [{ layerName: 'Kestrel Health', round: 'Screen', categoryName: 'Behavioral', label: 'needs-work', minutesBefore: 60, minutesAfter: 0 }],
});

const option = (id: ReplanOption, extra: Partial<OptionView> = {}): OptionView => {
  const p = id === 'trim' ? TRIM : preview(id);
  return { id, label: REPLAN_LABELS[id], summary: p.summary, recommended: id === 'trim', available: true, note: null, input: { option: id }, preview: p, ...extra };
};

export function catchUpView(extra: Partial<CatchUpView> = {}): CatchUpView {
  return {
    library: true, hasPlan: true, today: '2026-12-29', schedule: BEHIND, week: null, ended: false, weeksLeft: 2,
    roles: [{ id: 'northwind', name: 'Northwind Robotics' }, { id: 'kestrel', name: 'Kestrel Health' }],
    options: [option('trim'), option('add-time', { input: { option: 'add-time', extraHours: 2, weeks: 2 } }), option('narrow', { input: { option: 'narrow', role: 'kestrel' } }), option('pause')],
    rebuild: { planner: PLANNER, proposal: null }, ...extra,
  };
}

export const weekOptions = (week: number) => [option('week-trim', { input: { option: 'week-trim', week }, preview: preview('week-trim', { input: { option: 'week-trim', week } }) }), option('week-move', { input: { option: 'week-move', week } })];
