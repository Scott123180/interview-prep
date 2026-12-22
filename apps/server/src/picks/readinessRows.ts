import { FOUNDATION, type ReadinessView } from '@interview-prep/shared';
import type { Candidate } from './candidates.ts';

export const countsTowardFoundation = (c: Pick<Candidate, 'layer' | 'also'>) => c.layer === FOUNDATION || c.also.includes(FOUNDATION);

/**
 * The plan's readiness rows that speak to a candidate (research R2): its type, in its layer (and the
 * foundation when it counts toward it; any layer for a never-practiced question), for its round when it
 * has one (rows without a round count too). The labels are 012's; nothing is recomputed here.
 */
export function readinessRows(c: Candidate, rows: readonly ReadinessView[]): ReadinessView[] {
  return rows.filter((r) => {
    const layer = c.source === 'question' || r.layer === c.layer || (r.layer === FOUNDATION && countsTowardFoundation(c));
    const round = c.roundName === null || r.round === null || r.round === c.roundName;
    return r.category === c.type && layer && round;
  });
}
