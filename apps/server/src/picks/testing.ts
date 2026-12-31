import { type ItemView, type LayerView, ON_TRACK_SCHEDULE, type PlanBody, type ReadinessView, type WeekView } from '@interview-prep/shared';
import type { SessionFact } from '../history/index.ts';
import type { Catalog, PickContext, RoleRounds } from './context.ts';

/** Test-only builders: a plan view, roles with rounds, session facts and a small catalog. Today is Tue 2026-12-22. */

export const TODAY = '2026-12-22';

export function item(id: string, extra: Partial<ItemView> = {}): ItemView {
  return {
    id, title: `Item ${id}`, layer: 'foundation', also: [], kind: 'drill', minutes: 30, day: null, category: 'behavioral', categoryName: 'Behavioral',
    question: null, questionTitle: null, collection: null, round: null, condition: null, reason: 'Why.', status: 'todo', doneBy: null, session: null, ...extra,
  };
}

export function layer(id: string, extra: Partial<LayerView> = {}): LayerView {
  const foundation = id === 'foundation';
  return { id, kind: foundation ? 'foundation' : 'role', name: foundation ? 'Foundation' : 'Kestrel Health', title: foundation ? null : 'Staff SWE', summary: 'S.', share: 50, next: null, roleState: foundation ? null : 'active', ...extra };
}

export function week(number: number, items: ItemView[], extra: Partial<WeekView> = {}): WeekView {
  return { number, start: '2026-12-21', end: '2026-12-27', theme: 'T', plannedMinutes: 0, availableMinutes: 300, foundationMinutes: 0, current: number === 1, flags: [], items, ...extra };
}

export function row(extra: Partial<ReadinessView> = {}): ReadinessView {
  return { layer: 'foundation', layerName: 'Foundation', round: null, category: 'behavioral', categoryName: 'Behavioral', target: 3, mean: null, sessions: 0, label: 'on-track', ...extra };
}

export function planBody(items: ItemView[], extra: Partial<PlanBody> = {}): PlanBody {
  return {
    start: '2026-12-21', end: '2027-01-17', weeklyMinutes: 300, currentWeek: 1, ended: false, generatedAt: '2026-12-21T09:00:00.000Z',
    generatedWith: { provider: 'fake', model: 'm', effort: 'high' }, note: null, rules: { practiceDays: ['mon', 'tue', 'sat'], maxMocksPerWeek: 3, foundationFloor: 25 },
    layers: [layer('foundation'), layer('kestrel')], weeks: [week(1, items), week(2, [])], readiness: [], notInPlan: [], schedule: ON_TRACK_SCHEDULE, ...extra,
  };
}

export function fact(id: string, extra: Partial<SessionFact> = {}): SessionFact {
  return { id, day: '2026-12-20', started: '2026-12-20T10:00:00.000Z', status: 'completed', type: 'people-management', questions: [], role: null, round: null, story: null, answered: true, score: null, dimensions: [], delivery: [], starts: [], signal: null, loop: null, solo: null, ...extra };
}

export function roleRounds(slug: string, rounds: RoleRounds['rounds'], extra: Partial<RoleRounds> = {}): RoleRounds {
  return { slug, company: slug === 'kestrel' ? 'Kestrel Health' : 'Northwind Robotics', title: 'Staff SWE', rounds, ...extra };
}

export const CATALOG: Catalog = {
  categories: [
    { id: 'behavioral', name: 'Behavioral', rounds: ['values'] },
    { id: 'people-management', name: 'People management', rounds: ['people'] },
    { id: 'system-design', name: 'System design', rounds: ['design'] },
    { id: 'coding', name: 'Coding' },
    { id: 'open-ended', name: 'Open-ended', rounds: ['screen', 'chat'] },
  ],
  questions: [
    { id: 'behavioral-conflict', title: 'A conflict', category: 'behavioral' },
    { id: 'behavioral-led-incident', title: 'Leading a production incident', category: 'behavioral' },
    { id: 'people-underperformer', title: 'Managing an underperformer', category: 'people-management' },
    { id: 'design-notification-service', title: 'Notification service', category: 'system-design' },
  ],
};

export function context(extra: Partial<PickContext> = {}): PickContext {
  return { today: TODAY, plan: planBody([]), roles: [roleRounds('kestrel', [])], facts: [], catalog: CATALOG, ...extra };
}
