import { type Rubric, SMALL_TALK_RUBRIC, type Track } from '@interview-prep/shared';

export const GENERAL_RUBRIC = 'general';

export interface RubricQuery {
  /** The session's interview type (a taxonomy category). */
  type: string;
  /** The track of the session's level; undefined when the level is not on the scale. */
  track: Track | undefined;
  /** The `rubric` reference of each answered question, in order. */
  questionRubrics: readonly (string | undefined)[];
}

/** The rubric most questions name (earliest on a tie), among those that exist. */
function namedByQuestions(byId: ReadonlyMap<string, Rubric>, refs: RubricQuery['questionRubrics']): Rubric | undefined {
  const counts = new Map<string, number>();
  for (const ref of refs) if (ref !== undefined && byId.has(ref)) counts.set(ref, (counts.get(ref) ?? 0) + 1);
  let best: string | undefined;
  for (const [id, count] of counts) if (best === undefined || count > counts.get(best)!) best = id;
  return best === undefined ? undefined : byId.get(best);
}

/** A session's rubric (research R2, D-095): question references, then the type and track, then `general`. */
export function chooseRubric(all: readonly Rubric[], query: RubricQuery): Rubric | undefined {
  // The small-talk rubric rates only the warm-up, never the interview (028).
  const rubrics = all.filter((r) => r.id !== SMALL_TALK_RUBRIC);
  const byId = new Map(rubrics.map((r) => [r.id, r]));
  const named = namedByQuestions(byId, query.questionRubrics);
  if (named) return named;
  const serves = (r: Rubric) => r.categories.includes(query.type) && (!r.tracks || query.track === undefined || r.tracks.includes(query.track));
  const candidates = rubrics.filter(serves).sort((a, b) => Number(b.id === query.type) - Number(a.id === query.type) || a.id.localeCompare(b.id));
  return candidates[0] ?? byId.get(GENERAL_RUBRIC);
}
