import { type FieldError, type IntakeFile, type IntakeInput, type RoleSummary, type SavedIntake, WEEKDAYS } from '@interview-prep/shared';
import type { ContentSnapshot } from '../content/index.ts';

/** The intake as saved (data-model.md Intake): only the chosen tracks' targets, days in week order. */
export function intakeFile(input: IntakeInput, saved: string): IntakeFile {
  const target_levels = Object.fromEntries(input.tracks.map((t) => [t, input.targetLevels[t]!]));
  const file: IntakeFile = {
    tracks: input.tracks,
    target_levels,
    ...(input.weeks !== undefined ? { weeks: input.weeks } : { until: input.until! }),
    weekly_hours: input.weeklyHours,
    days: [...input.days].sort((a, b) => WEEKDAYS.indexOf(a) - WEEKDAYS.indexOf(b)),
    ...(input.levelToday ? { level_today: input.levelToday } : {}),
    ...(input.currentRole ? { current_role: input.currentRole } : {}),
    roles: input.roles,
    self_ratings: input.selfRatings,
    ...(input.notes ? { notes: input.notes } : {}),
    saved,
  };
  return file;
}

export function intakeView(file: IntakeFile): SavedIntake {
  return {
    tracks: file.tracks,
    targetLevels: file.target_levels,
    ...(file.weeks !== undefined ? { weeks: file.weeks } : {}),
    ...(file.until !== undefined ? { until: file.until } : {}),
    weeklyHours: file.weekly_hours,
    days: file.days,
    ...(file.level_today ? { levelToday: file.level_today } : {}),
    ...(file.current_role ? { currentRole: file.current_role } : {}),
    roles: file.roles,
    selfRatings: file.self_ratings,
    ...(file.notes ? { notes: file.notes } : {}),
  };
}

export const isActiveRole = (r: RoleSummary) => !r.archived && r.stage !== 'closed';

/** Problems the schema cannot see: levels on the scale, known categories, active roles (FR-002). */
export function intakeProblems(input: IntakeInput, snapshot: ContentSnapshot, roles: readonly RoleSummary[]): FieldError[] {
  const problems: FieldError[] = [];
  for (const track of input.tracks) {
    const levels = snapshot.scale.tracks[track].levels;
    if (!levels.some((l) => l.id === input.targetLevels[track])) problems.push({ field: `targetLevels.${track}`, message: `Pick a level of the ${snapshot.scale.tracks[track].name} track.` });
  }
  const all = [...snapshot.scale.tracks.em.levels, ...snapshot.scale.tracks.ic.levels];
  if (input.levelToday && !all.some((l) => l.id === input.levelToday)) problems.push({ field: 'levelToday', message: 'Pick a level of the scale.' });
  const unknown = Object.keys(input.selfRatings).find((id) => !snapshot.taxonomy.categories.some((c) => c.id === id));
  if (unknown) problems.push({ field: 'selfRatings', message: `"${unknown}" is not an interview category.` });
  const active = new Set(roles.filter(isActiveRole).map((r) => r.slug));
  const inactive = input.roles.find((slug) => !active.has(slug));
  if (inactive) problems.push({ field: 'roles', message: `"${inactive}" is not an active role. Pick roles that are not closed or archived.` });
  return problems;
}
