import { changeOf, FOUNDATION, type ReadinessLabel, SCORE_STEADY, type TargetFile } from '@interview-prep/shared';
import type { SessionFact } from '../history/index.ts';

const LATEST = 3;
const ALMOST = 0.5;

export interface Readiness {
  mean: number | null;
  sessions: number;
  label: ReadinessLabel;
  /** Mean of the up to three graded sessions before the latest three (022). */
  previous: number | null;
  trend: ReturnType<typeof changeOf>;
}

const meanOf = (facts: readonly SessionFact[]) => (facts.length === 0 ? null : Math.round((facts.reduce((sum, f) => sum + f.score!, 0) / facts.length) * 10) / 10);

/** The target's graded sessions, newest first: the round's own when it has any (D-181). */
function gradedFor(target: TargetFile, facts: readonly SessionFact[]): SessionFact[] {
  const graded = facts.filter((f) => f.score !== null && f.type === target.category && (target.layer === FOUNDATION || f.role === target.layer));
  const ofRound = target.round === undefined ? [] : graded.filter((f) => f.round === target.round);
  return (ofRound.length > 0 ? ofRound : graded).sort((a, b) => b.started.localeCompare(a.started));
}

/** Readiness for one target (research R8, D-181): the latest three graded sessions against the target, with their trend (022). */
export function readinessOf(target: TargetFile, facts: readonly SessionFact[]): Readiness {
  const sorted = gradedFor(target, facts);
  const mean = meanOf(sorted.slice(0, LATEST));
  const previous = meanOf(sorted.slice(LATEST, 2 * LATEST));
  const trend = changeOf(mean, previous, SCORE_STEADY);
  if (mean === null) return { mean: null, sessions: 0, label: 'not-measured', previous, trend };
  const label = mean >= target.target ? 'on-track' : mean >= target.target - ALMOST ? 'almost' : 'needs-work';
  return { mean, sessions: Math.min(sorted.length, LATEST), label, previous, trend };
}
