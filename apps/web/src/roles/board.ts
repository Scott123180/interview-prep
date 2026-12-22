import { type ReadinessView, type RoleSummary, type Stage, STAGE_LABELS, STAGES, weakestReadiness } from '@interview-prep/shared';

export interface Lane {
  stage: Stage;
  label: string;
  roles: RoleSummary[];
}

/** Sooner next date first (none last), then company. */
function byNextThenCompany(a: RoleSummary, b: RoleSummary): number {
  const da = a.next?.date ?? '9999';
  const db = b.next?.date ?? '9999';
  return da.localeCompare(db) || a.company.localeCompare(b.company);
}

/** The board: one lane per stage in order, holding the roles that are not archived (FR-007). */
export function lanesOf(roles: readonly RoleSummary[]): Lane[] {
  const shown = roles.filter((r) => !r.archived);
  return STAGES.map((stage) => ({ stage, label: STAGE_LABELS[stage], roles: shown.filter((r) => r.stage === stage).sort(byNextThenCompany) }));
}

export function countsOf(roles: readonly RoleSummary[]) {
  const shown = roles.filter((r) => !r.archived);
  return { active: shown.filter((r) => r.stage !== 'closed').length, closed: shown.filter((r) => r.stage === 'closed').length, archived: roles.length - shown.length };
}

/** The weakest readiness row per plan layer (D-200): role slugs and `foundation`. */
export function readinessByLayer(rows: readonly ReadinessView[]): ReadonlyMap<string, ReadinessView> {
  const layers = new Set(rows.map((r) => r.layer));
  return new Map([...layers].map((layer) => [layer, weakestReadiness(rows.filter((r) => r.layer === layer))!]));
}
