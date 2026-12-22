import type { Role, RoleDetail, RoleSummary, RoleThemes, ScaleTrack } from '@interview-prep/shared';

/** Test-only data for the roles screens. */

export const EM_TRACK: ScaleTrack = {
  id: 'em',
  name: 'Engineering manager',
  levels: [
    { id: 'em', name: 'EM', summary: 'Runs one team.' },
    { id: 'senior_em', name: 'Senior EM', summary: 'Runs several teams.' },
    { id: 'director', name: 'Director', summary: 'Leads managers.' },
    { id: 'sr_director', name: 'Sr Director', summary: 'Leads an org.' },
  ],
};

export function summary(overrides: Partial<RoleSummary> = {}): RoleSummary {
  return { slug: 'acme-em', company: 'Acme', title: 'Engineering Manager', track: 'em', stage: 'applied', levelName: null, level: null, pending: false, next: null, lesson: null, archived: false, ...overrides };
}

export function role(overrides: Partial<Role> = {}): Role {
  return {
    slug: 'northwind-senior-em', company: 'Northwind Robotics', title: 'Senior EM, Autonomy', track: 'em', levelName: 'M2', level: null, suggestion: null,
    stage: 'interviewing', applied: '2026-12-02', next: null, rounds: [], contacts: [], links: [], values: [], jobDescription: null, notes: null, lesson: null,
    archived: false, created: '2026-12-01T09:00:00.000Z', updated: '2026-12-01T09:00:00.000Z', ...overrides,
  };
}

export const SUGGESTED = {
  id: 'senior_em', status: 'suggested' as const, setBy: 'ai' as const, confidence: 'high' as const, rationale: 'Two teams is Senior EM scope.',
  evidence: [{ source: 'job_description' as const, text: 'Lead 2 teams' }, { source: 'level_name' as const, text: 'M2 is the second manager level' }],
  forLevelName: 'M2', at: '2026-12-03T09:00:00.000Z', confirmedAt: null,
};
export const CONFIRMED = { ...SUGGESTED, status: 'confirmed' as const, confirmedAt: '2026-12-03T09:05:00.000Z' };

export function detail(overrides: Partial<Role> = {}, extra: Partial<RoleDetail> = {}): RoleDetail {
  return {
    role: role(overrides), file: '/lib/roles/northwind-senior-em/role.yaml', timeline: [{ at: '2026-12-01T09:00:00.000Z', kind: 'created', stage: 'researching' }],
    timelineIssues: [], track: EM_TRACK, next: null, stale: false, calibration: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
    themes: null, themesIssue: null, themesStale: false, extraction: { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' }, ...extra,
  };
}

export const SUGGESTED_THEMES: RoleThemes = {
  status: 'suggested',
  themes: [
    { name: 'Scaling teams', keywords: ['scaling', 'hiring'], quote: 'Experience scaling teams', setBy: 'ai' },
    { name: 'On-call health', keywords: ['on-call', 'incident'], quote: 'on-call health', setBy: 'ai' },
  ],
  extractedWith: { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' },
  extractedAt: '2026-12-19T10:00:00.000Z',
  confirmedAt: null,
  jobDescriptionHash: '4f1c2a9be0d3c771',
  leftOut: 0,
};
export const CONFIRMED_THEMES: RoleThemes = { ...SUGGESTED_THEMES, status: 'confirmed', confirmedAt: '2026-12-19T10:05:00.000Z' };
