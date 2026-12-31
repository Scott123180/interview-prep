import { CODING_TYPE, FOUNDATION, type ItemState, type PlanFile, type PlanItemFile, weekOf } from '@interview-prep/shared';
import type { SessionFact } from '../history/index.ts';

/** An item's state: by hand, done from a session, or to do (research R7, D-180). */
export interface ItemProgress {
  status: ItemState;
  doneBy: 'you' | 'session' | null;
  session: string | null;
}

const TODO: ItemProgress = { status: 'todo', doneBy: null, session: null };
const canMatch = (item: PlanItemFile) => item.status === undefined && (item.kind === 'mock' || item.kind === 'drill') && (item.question !== undefined || item.category !== undefined);

/** A solved solo attempt (036) counts for a coding drill or a drill of that problem, never a mock (D-558 answer 4). */
function soloMatches(item: PlanItemFile, f: SessionFact & { solo: NonNullable<SessionFact['solo']> }): boolean {
  if (item.kind !== 'drill' || !f.solo.solved) return false;
  return item.question !== undefined ? item.question === f.solo.question : item.category === CODING_TYPE;
}

function matches(item: PlanItemFile, f: SessionFact): boolean {
  if (item.layer !== FOUNDATION && f.role !== item.layer) return false;
  if (f.solo) return soloMatches(item, { ...f, solo: f.solo });
  return item.question !== undefined ? f.questions.includes(item.question) : f.type === item.category;
}

/** Every item's state; done from sessions is derived here, never stored. */
export function progressOf(plan: PlanFile, facts: readonly SessionFact[]): Map<string, ItemProgress> {
  const progress = new Map<string, ItemProgress>();
  for (const item of plan.weeks.flatMap((w) => w.items)) {
    progress.set(item.id, item.status ? { status: item.status, doneBy: item.status === 'done' ? 'you' : null, session: null } : TODO);
  }
  const finished = facts.filter((f) => f.status !== 'active' && f.answered).sort((a, b) => a.started.localeCompare(b.started) || a.id.localeCompare(b.id));
  for (const f of finished) {
    const week = plan.weeks[weekOf(plan.start, f.day) - 1];
    const item = week?.items.find((i) => canMatch(i) && progress.get(i.id)?.status === 'todo' && matches(i, f));
    if (item) progress.set(item.id, { status: 'done', doneBy: 'session', session: f.id });
  }
  return progress;
}
