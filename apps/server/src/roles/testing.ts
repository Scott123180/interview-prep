import type { Role } from '@interview-prep/shared';

/** A role with every optional field empty; tests override what they need. */
export function makeRole(overrides: Partial<Role> = {}): Role {
  return {
    slug: 'acme-em', company: 'Acme', title: 'Engineering Manager', track: 'em', levelName: null, level: null, suggestion: null,
    stage: 'researching', applied: null, next: null, rounds: [], contacts: [], links: [], values: [], jobDescription: null, notes: null,
    lesson: null, archived: false, created: '2026-12-01T09:00:00.000Z', updated: '2026-12-01T09:00:00.000Z', ...overrides,
  };
}
