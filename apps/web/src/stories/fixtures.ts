import type { Competency, Story, StoryBankView, StoryView } from '@interview-prep/shared';

/** A complete, quantified story; tests override what they need. */
export function makeStory(overrides: Partial<Story> = {}): Story {
  return {
    slug: 'on-call', title: 'On-call turnaround', notes: '', situation: 'Six-person team.', task: 'Fix reliability.', action: 'Pairing and runbooks.', result: 'Zero missed pages in 60 days.',
    competencies: ['performance'], tracks: ['em'], roles: [], metrics: [], strength: null, lastRehearsed: null, source: 'manual', sourceRef: null, draft: false,
    created: '2026-12-20T10:00:00.000Z', updated: '2026-12-20T10:00:00.000Z', file: '/library/stories/on-call.md', ...overrides,
  };
}

export const COMPETENCIES: Competency[] = [
  { id: 'leadership', name: 'Leadership', group: 'behavioral', companies: [] },
  { id: 'conflict', name: 'Conflict', group: 'behavioral', companies: [] },
  { id: 'performance', name: 'Performance', group: 'people-management', companies: [] },
  { id: 'ownership', name: 'Ownership', group: 'values', companies: ['Northwind Robotics'] },
];

export function bankView(overrides: Partial<StoryBankView> = {}): StoryBankView {
  return { library: true, stories: [makeStory()], competencies: COMPETENCIES, roles: [{ slug: 'northwind', name: 'Northwind Robotics · Senior EM', active: true }], issues: [], ...overrides };
}

export function storyView(overrides: Partial<Story> = {}, extra: Partial<StoryView> = {}): StoryView {
  return { story: makeStory(overrides), rehearsals: { count: 0, lastScore: null, lastSession: null }, competencies: COMPETENCIES, roles: bankView().roles, ...extra };
}
