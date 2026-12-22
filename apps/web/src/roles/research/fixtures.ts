import type { Brief, ResearchView } from '@interview-prep/shared';

/** Test data for the Research tab (018). */

export function brief(overrides: Partial<Brief> = {}): Brief {
  return {
    company: 'Northwind Robotics',
    title: 'Senior EM, Autonomy',
    generatedAt: '2026-12-22T09:00:00.000Z',
    ai: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
    dropped: 0,
    sources: [
      { n: 1, url: 'https://northwind.example/blog/fleet-data', title: 'Fleet data at Northwind', accessed: '2026-12-22', published: '2026-10-02' },
      { n: 2, url: 'https://northwind.example/careers/values', title: 'Our values', accessed: '2026-12-22', published: null },
      { n: 3, url: 'https://reports.example/northwind', title: 'Interview reports', accessed: '2026-12-22', published: null },
    ],
    sections: [
      { id: 'products', findings: [{ text: 'Autonomy platform serves three robot lines.', sources: [1] }] },
      { id: 'culture', findings: [{ text: 'Safety reviews before every fleet rollout.', sources: [1, 2] }] },
      { id: 'values', findings: [{ text: 'Stated values: Safety first, Own the outcome.', sources: [2] }] },
      { id: 'interviews', findings: [{ text: 'Candidates report a working-session design round.', sources: [3] }] },
      { id: 'news', findings: [] },
    ],
    suggestions: {
      values: { state: 'pending', items: [{ name: 'Safety first', description: 'Stop the line when unsafe.', sources: [2] }, { name: 'Own the outcome', sources: [2] }] },
      persona: { state: 'pending', name: 'Safety-minded hiring manager', pushback: 'medium', description: 'Asks for the safety call.', rounds: ['hiring manager'], sources: [3] },
      questions: { state: 'pending', items: [{ text: 'Tell me about stopping a launch.', category: 'behavioral', sources: [3] }] },
      level: { state: 'pending', text: 'Senior EMs lead two or three teams.', sources: [3] },
      process: { state: 'pending', text: 'Four rounds, including a working session.', sources: [3] },
    },
    file: '/library/roles/northwind-senior-em/research/2026-12-22-brief.md',
    ageDays: 0,
    stale: false,
    ...overrides,
  };
}

export function researchView(overrides: Partial<ResearchView> = {}): ResearchView {
  return {
    slug: 'northwind-senior-em',
    company: 'Northwind Robotics',
    state: 'ready',
    brief: brief(),
    issue: null,
    running: null,
    failure: null,
    research: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
    folder: 'roles/northwind-senior-em/research/',
    values: [],
    ...overrides,
  };
}

export const emptyResearch = (overrides: Partial<ResearchView> = {}) => researchView({ state: 'none', brief: null, ...overrides });
