import type { Role, RoleDetail, RoleSummary, ScaleTrack } from '@interview-prep/shared';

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
    stage: 'interviewing', applied: '2026-12-02', next: null, rounds: [], contacts: [], links: [], jobDescription: null, notes: null, lesson: null,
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
    timelineIssues: [], track: EM_TRACK, next: null, stale: false, calibration: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' }, ...extra,
  };
}
