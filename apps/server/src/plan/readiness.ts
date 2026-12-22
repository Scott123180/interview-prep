import { FOUNDATION, type ReadinessLabel, type TargetFile } from '@interview-prep/shared';
import type { SessionFact } from '../history/index.ts';

const LATEST = 3;
const ALMOST = 0.5;

export interface Readiness {
  mean: number | null;
  sessions: number;
  label: ReadinessLabel;
}

/** Readiness for one target (research R8, D-181): the latest three graded sessions against the target. */
export function readinessOf(target: TargetFile, facts: readonly SessionFact[]): Readiness {
  const graded = facts.filter((f) => f.score !== null && f.type === target.category && (target.layer === FOUNDATION || f.role === target.layer));
  const ofRound = target.round === undefined ? [] : graded.filter((f) => f.round === target.round);
  const latest = (ofRound.length > 0 ? ofRound : graded).sort((a, b) => b.started.localeCompare(a.started)).slice(0, LATEST);
  if (latest.length === 0) return { mean: null, sessions: 0, label: 'not-measured' };
  const mean = Math.round((latest.reduce((sum, f) => sum + f.score!, 0) / latest.length) * 10) / 10;
  const label = mean >= target.target ? 'on-track' : mean >= target.target - ALMOST ? 'almost' : 'needs-work';
  return { mean, sessions: latest.length, label };
}
