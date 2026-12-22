import type { CalibrationAnswer, LevelMapping, LevelSuggestion, Role, RoleInput, TimelineEvent } from '@interview-prep/shared';

/** A change to a role and the timeline events that record it. */
export interface Change {
  role: Role;
  events: TimelineEvent[];
}

/** The candidate a confirmation resolves: a pending suggestion, else a suggested level. */
function candidateOf(role: Role): LevelSuggestion | LevelMapping | null {
  if (role.suggestion) return role.suggestion;
  return role.level?.status === 'suggested' ? role.level : null;
}

/** Store an AI answer: as the level while none is confirmed, else beside it (D-124). */
export function withSuggestion(role: Role, answer: CalibrationAnswer, at: string, forLevelName: string | null): Change {
  const suggestion: LevelSuggestion = { id: answer.level, confidence: answer.confidence, rationale: answer.rationale, evidence: answer.evidence, forLevelName, at };
  const events: TimelineEvent[] = [{ at, kind: 'level-suggested', level: answer.level, confidence: answer.confidence }];
  if (role.level?.status === 'confirmed') return { role: { ...role, suggestion }, events };
  const level: LevelMapping = { ...suggestion, status: 'suggested', setBy: 'ai', confirmedAt: null };
  return { role: { ...role, level, suggestion: null }, events };
}

/** Confirm `levelId`: the AI's when it matches the candidate, yours otherwise (data-model.md transitions). */
export function withConfirmed(role: Role, levelId: string, at: string): Change {
  const candidate = candidateOf(role);
  const byAi = candidate?.id === levelId;
  // Keeping the confirmed level over a pending suggestion: the level stays as it was.
  if (!byAi && role.level?.status === 'confirmed' && role.level.id === levelId) {
    return { role: { ...role, suggestion: null }, events: [{ at, kind: 'level-confirmed', level: levelId, by: role.level.setBy }] };
  }
  const level: LevelMapping = {
    id: levelId,
    status: 'confirmed',
    setBy: byAi ? 'ai' : 'you',
    confidence: byAi ? candidate.confidence : null,
    rationale: candidate?.rationale ?? null,
    evidence: candidate?.evidence ?? [],
    forLevelName: candidate?.forLevelName ?? null,
    at: candidate?.at ?? at,
    confirmedAt: at,
  };
  return { role: { ...role, level, suggestion: null }, events: [{ at, kind: 'level-confirmed', level: levelId, by: level.setBy }] };
}

const EDITABLE = ['company', 'title', 'track', 'levelName', 'applied', 'next', 'rounds', 'contacts', 'links', 'jobDescription', 'notes', 'lesson'] as const;

/** The input as role fields (absent values become null or empty lists). */
function fieldsOf(input: RoleInput): Pick<Role, (typeof EDITABLE)[number]> {
  return {
    company: input.company, title: input.title, track: input.track, levelName: input.levelName ?? null, applied: input.applied ?? null,
    next: input.next ?? null, rounds: (input.rounds ?? []).map((r) => ({ name: r.name, date: r.date ?? null, done: r.done })),
    contacts: (input.contacts ?? []).map((c) => ({ name: c.name, relation: c.relation ?? null, email: c.email ?? null })),
    links: input.links ?? [], jobDescription: input.jobDescription ?? null, notes: input.notes ?? null, lesson: input.lesson ?? null,
  };
}

/** A new role from the Add role form. */
export function newRole(slug: string, input: RoleInput, at: string): Change {
  const stage = input.stage ?? 'researching';
  const role: Role = { slug, ...fieldsOf(input), level: null, suggestion: null, stage, values: [], archived: false, created: at, updated: at };
  return { role, events: [{ at, kind: 'created', stage }] };
}

/** Apply an edit; a track change drops the level and suggestion, which belong to the old track. */
export function withEdit(role: Role, input: RoleInput, at: string): Change {
  const fields = fieldsOf(input);
  const changed = EDITABLE.filter((key) => JSON.stringify(fields[key]) !== JSON.stringify(role[key]));
  const stage = input.stage ?? role.stage;
  const trackChanged = fields.track !== role.track;
  const next: Role = { ...role, ...fields, stage, ...(trackChanged ? { level: null, suggestion: null } : {}) };
  const events: TimelineEvent[] = [];
  if (stage !== role.stage) events.push({ at, kind: 'stage', from: role.stage, to: stage });
  if (changed.length > 0) events.push({ at, kind: 'edited', fields: [...changed] });
  return { role: next, events };
}

/** The pending candidate was made for another level name than the role has now. */
export function isStale(role: Role): boolean {
  const candidate = candidateOf(role);
  return candidate !== null && candidate.forLevelName !== role.levelName;
}
