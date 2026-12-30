import { ON_TRACK_SCHEDULE, type FeedbackReport, type InboxItem, type ItemView, type OfferView, type PlanBody, type RoleDetail, type SessionView } from '@interview-prep/shared';
import type { ContextInput } from './context.ts';

/** Test-only builders for the coach's context data. */

export function itemView(id: string, extra: Partial<ItemView> = {}): ItemView {
  return {
    id, title: `Item ${id}`, layer: 'foundation', also: [], kind: 'drill', minutes: 30, day: 'mon', category: null, categoryName: null, question: null, questionTitle: null,
    collection: null, round: null, condition: null, reason: 'Why.', status: 'todo', doneBy: null, session: null, ...extra,
  };
}

const week = (number: number, items: ItemView[], current = false) => ({
  number, start: `2026-12-${String(14 + number * 7).padStart(2, '0')}`, end: `2026-12-${String(20 + number * 7).padStart(2, '0')}`, theme: `Week ${number}`,
  plannedMinutes: items.reduce((n, i) => n + i.minutes, 0), availableMinutes: 240, foundationMinutes: 0, current, flags: [], items,
});

export const PLAN_BODY: PlanBody = {
  start: '2026-12-21', end: '2027-01-10', weeklyMinutes: 240, currentWeek: 2, ended: false, generatedAt: '2026-12-21T09:00:00.000Z',
  generatedWith: { provider: 'fake', model: 'x', effort: 'high' }, note: null,
  rules: { practiceDays: ['mon', 'wed', 'sat'], maxMocksPerWeek: 3, foundationFloor: 25 },
  layers: [
    { id: 'foundation', kind: 'foundation', name: 'Foundation', title: null, summary: 'Core.', share: 70, next: null, roleState: null },
    { id: 'northwind', kind: 'role', name: 'Northwind Robotics', title: 'Senior EM', summary: 'Design.', share: 30, next: { name: 'Onsite', date: '2027-01-14' }, roleState: 'active' },
  ],
  weeks: [
    week(1, [itemView('i1', { title: 'Write stories' }), itemView('i2', { status: 'done' })]),
    week(2, [itemView('i3', { title: 'Design mock', kind: 'mock', layer: 'northwind', categoryName: 'System design', round: 'Onsite', day: 'sat', minutes: 60 }), itemView('i4', { status: 'done' })], true),
    week(3, [itemView('i5', { title: 'Estimates drill' })]),
  ],
  readiness: [{ layer: 'northwind', layerName: 'Northwind Robotics', round: 'Onsite', category: 'system-design', categoryName: 'System design', target: 3.5, mean: null, sessions: 0, label: 'not-measured' }],
  notInPlan: [],
  schedule: { ...ON_TRACK_SCHEDULE, state: 'behind', label: 'Behind', reasons: ['1 item missed (30 min).'] },
};

export function roleDetail(slug: string, company: string, extra: Partial<RoleDetail['role']> = {}): RoleDetail {
  return {
    role: {
      slug, company, title: 'Senior EM', track: 'em', levelName: 'M2', level: null, suggestion: null, stage: 'interviewing', applied: null, next: null,
      rounds: [{ name: 'Onsite', date: '2027-01-14', done: false }], contacts: [], links: [], values: [], jobDescription: null, notes: null, lesson: null, archived: false, created: null, updated: null, ...extra,
    },
    file: `/lib/roles/${slug}/role.yaml`, timeline: [], timelineIssues: [], next: null, stale: false,
    track: { id: 'em', name: 'Engineering manager', levels: [] }, calibration: { provider: 'fake', model: 'x', effort: 'medium' },
    themes: null, themesIssue: null, themesStale: false, extraction: { provider: 'fake', model: 'x', effort: 'low' },
  };
}

export function inboxItem(id: string, extra: Partial<InboxItem> = {}): InboxItem {
  return { id, title: `Email ${id}`, source: 'paste', fileName: null, received: '2026-12-20T10:00:00.000Z', status: 'new', role: null, roleQuote: null, extraction: null, suggestions: [], text: 'Hello from the recruiter.', file: `/lib/inbox/${id}.md`, ...extra };
}

export const SESSION: SessionView = {
  id: '2026-12-09-behavioral', file: '/lib/sessions/x/session.md',
  setup: { type: 'behavioral', level: 'senior_em', persona: 'hiring-manager', pushback: 'medium', source: { kind: 'category' }, length: { kind: 'questions', count: 1 }, feedback: 'end' },
  labels: { type: 'Behavioral', level: 'Senior EM', persona: 'Hiring manager' }, ai: { provider: 'fake', model: 'x', effort: 'low' },
  status: 'completed', paused: false, phase: 'done', busy: false, questionNumber: 1, questionCount: 1, followUpsAsked: 0,
  startedAt: '2026-12-09T10:00:00.000Z', endedAt: '2026-12-09T10:20:00.000Z', elapsedMs: 1, remainingMs: null,
  transcript: [
    { speaker: 'interviewer', kind: 'question', question: 1, text: 'Tell me about a disagreement.' },
    { speaker: 'you', kind: 'answer', question: 1, text: 'I decided to bring data.' },
  ],
  questions: [{ id: 'behavioral-disagree', title: 'Disagreement' }], scratchpad: '', failure: null,
};

export const REPORT: FeedbackReport = {
  session: '2026-12-09-behavioral', graded: '2026-12-09T11:00:00.000Z', level: { id: 'senior_em', name: 'Senior EM' }, rubric: { id: 'behavioral-em', name: 'Behavioral (EM)' },
  ai: { provider: 'fake', model: 'x', effort: 'high' }, signal: 'lean-hire', summary: 'Data, but no result.',
  dimensions: [{ id: 'specifics', name: 'Specifics', score: 2, comment: 'No numbers.', evidence: [] }],
  questions: [{ id: 'behavioral-disagree', title: 'Disagreement', number: 1, score: 3, comment: 'Say the result.', strengths: [], gaps: ['No result'], highlights: [], outline: [{ label: 'S', text: 'x' }, { label: 'R', text: 'y' }] }],
  quotes: { repaired: 0, dropped: 0 }, nextSteps: ['Retell it with the result.', 'Practice three conflict questions.'],
};

export const ALL_OFF = { plan: false, roles: null, sessions: false, inbox: false, stories: false };

export function contextInput(extra: Partial<ContextInput> = {}): ContextInput {
  return { mode: 'ask', sources: { plan: true, roles: ['northwind'], sessions: true, inbox: false, stories: false }, subject: null, plan: { body: PLAN_BODY, today: '2026-12-29', options: [] }, roles: [roleDetail('northwind', 'Northwind Robotics')], sessions: [], inbox: [], ...extra };
}

/** An open offer as the offers view gives it (024): Ferrous Pay at EM, below the role's Senior EM. */
export function offerView(extra: Partial<OfferView['offer']> = {}, view: Partial<OfferView> = {}): OfferView {
  return {
    offer: {
      slug: 'ferrous', file: '/lib/offers/ferrous.yaml', role: 'ferrous', levelName: 'EM II', level: 'em', currency: 'USD', base: 230000, bonusPercent: 10,
      equity: { kind: 'options', shares: null, percent: 0.08, strike: 4.1, years: 4, cliffMonths: 12 }, signOn: null, team: { name: 'Payments core', size: 9 }, teamMatch: false,
      work: 'hybrid', decideBy: '2027-01-24', status: 'open', notes: null, source: 'typed', sourceRef: null, created: null, updated: null, ...extra,
    },
    role: { slug: 'ferrous', company: 'Ferrous Pay', title: 'EM, Payments', track: 'em', levelName: 'EM II', level: { id: 'senior_em', name: 'Senior EM' }, archived: false },
    head: 'Ferrous Pay · EM II', levelName: 'EM', askedFor: 'Senior EM', yearOne: { cash: 253000, options: true, rsu: 'none' }, daysLeft: 6, warnings: [], ...view,
  };
}
