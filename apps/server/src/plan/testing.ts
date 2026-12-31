import type { PlanFile, PlanItemFile, RoleDetail } from '@interview-prep/shared';
import type { ReplanContext } from './context.ts';
import type { SessionFact } from '../history/index.ts';

/** Test-only builders for plans, items, session facts and role details. */

export function planItem(id: string, extra: Partial<PlanItemFile> = {}): PlanItemFile {
  return { id, title: `Item ${id}`, layer: 'foundation', also: [], kind: 'drill', minutes: 30, reason: 'Why.', ...extra };
}

export const PLAN: PlanFile = {
  start: '2026-12-21',
  weekly_minutes: 300,
  rules: { practice_days: ['mon', 'sat'], max_mocks_per_week: 3, foundation_floor: 25 },
  generated: '2026-12-21T09:00:00.000Z',
  generated_with: { provider: 'fake', model: 'claude-opus-5-5', effort: 'high' },
  note: 'Start with a baseline.',
  layers: [{ id: 'foundation', summary: 'Core.', rounds: [] }, { id: 'northwind', summary: 'Design.', rounds: [{ name: 'Onsite', date: '2027-01-14' }] }],
  weeks: [{ theme: 'Baseline', items: [{ id: 'i1', title: 'Baseline mock', layer: 'foundation', also: [], kind: 'mock', minutes: 35, day: 'mon', category: 'behavioral', reason: 'Measure first.' }] }],
  readiness: [{ layer: 'northwind', round: 'Onsite', category: 'behavioral', target: 3.5 }],
};

/** A plan with the given weeks (each a list of items). */
export const planWith = (weeks: PlanItemFile[][], extra: Partial<PlanFile> = {}): PlanFile => ({ ...PLAN, weeks: weeks.map((items, i) => ({ theme: `Week ${i + 1}`, items })), ...extra });

export function fact(id: string, extra: Partial<SessionFact> = {}): SessionFact {
  return { id, day: '2026-12-22', started: '2026-12-22T10:00:00.000Z', status: 'completed', type: 'behavioral', questions: [], role: null, round: null, story: null, answered: true, score: null, dimensions: [], delivery: [], starts: [], signal: null, loop: null, solo: null, ...extra };
}

export function roleDetail(slug: string, extra: Partial<RoleDetail['role']> = {}, more: Partial<RoleDetail> = {}): RoleDetail {
  return {
    role: {
      slug, company: 'Northwind Robotics', title: 'Senior EM', track: 'em', levelName: 'M2', level: null, suggestion: null, stage: 'interviewing', applied: null, next: null,
      rounds: [], contacts: [], links: [], values: [], jobDescription: null, notes: null, lesson: null, archived: false, created: null, updated: null, ...extra,
    },
    file: `/lib/roles/${slug}/role.yaml`, timeline: [], timelineIssues: [], next: null, stale: false,
    track: { id: 'em', name: 'Engineering manager', levels: [{ id: 'senior_em', name: 'Senior EM', summary: 'Several teams.' }] },
    calibration: { provider: 'fake', model: 'x', effort: 'medium' }, themes: null, themesIssue: null, themesStale: false, extraction: { provider: 'fake', model: 'x', effort: 'low' }, ...more,
  };
}

/**
 * A re-plan context (014) with a fixed day: states default to the items' hand states, names to
 * "Foundation" and "Northwind", categories to the built-in names used in fixtures.
 */
export function replanContext(plan: PlanFile, today: string, extra: Partial<ReplanContext> = {}): ReplanContext {
  return {
    plan, today, states: new Map(), readiness: [],
    names: new Map([['foundation', 'Foundation'], ['northwind', 'Northwind'], ['kestrel', 'Kestrel']]),
    categories: new Map([['behavioral', 'Behavioral'], ['system-design', 'System design'], ['coding', 'Coding'], ['people-management', 'People management']]),
    ...extra,
  };
}

/** Item ids per week. */
export const idsByWeek = (plan: PlanFile) => plan.weeks.map((w) => w.items.map((i) => i.id));
