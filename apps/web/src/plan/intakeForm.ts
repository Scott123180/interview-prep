import { type IntakeInput, PLAN_LIMITS, type SavedIntake, type Track, type Weekday, WEEKDAYS } from '@interview-prep/shared';

/** The Getting started form as typed (contracts/ui.md). */
export interface IntakeValues {
  tracks: Track[];
  targetLevels: { em: string; ic: string };
  horizon: 'weeks' | 'until';
  weeks: string;
  until: string;
  weeklyHours: string;
  days: Weekday[];
  levelToday: string;
  currentRole: string;
  roles: string[];
  selfRatings: Record<string, number>;
  notes: string;
}

export type IntakeErrors = Record<string, string>;
export const STEPS = ['Direction', 'About you', 'Self-check', 'Your plan'] as const;
export const intakeFieldId = (path: string) => `intake-${path.replace(/\./g, '-')}`;

export function emptyIntake(): IntakeValues {
  return {
    tracks: [], targetLevels: { em: '', ic: '' }, horizon: 'weeks', weeks: '4', until: '', weeklyHours: '5', days: ['mon', 'wed', 'thu', 'sat'],
    levelToday: '', currentRole: '', roles: [], selfRatings: {}, notes: '',
  };
}

/** The saved intake as form values; roles no longer active are left out (and said so). */
export function fromSaved(saved: SavedIntake, activeRoles: readonly string[]): { values: IntakeValues; leftOut: boolean } {
  const roles = saved.roles.filter((r) => activeRoles.includes(r));
  const values: IntakeValues = {
    ...emptyIntake(), tracks: saved.tracks, targetLevels: { em: saved.targetLevels.em ?? '', ic: saved.targetLevels.ic ?? '' },
    horizon: saved.until ? 'until' : 'weeks', weeks: saved.weeks ? String(saved.weeks) : '4', until: saved.until ?? '', weeklyHours: String(saved.weeklyHours),
    days: saved.days, levelToday: saved.levelToday ?? '', currentRole: saved.currentRole ?? '', roles, selfRatings: saved.selfRatings, notes: saved.notes ?? '',
  };
  return { values, leftOut: roles.length < saved.roles.length };
}

function directionErrors(v: IntakeValues): IntakeErrors {
  const errors: IntakeErrors = {};
  if (v.tracks.length === 0) errors.tracks = 'Pick at least one direction.';
  for (const t of v.tracks) if (!v.targetLevels[t]) errors[`targetLevels.${t}`] = 'Pick a target level for this direction.';
  const weeks = Number(v.weeks);
  if (v.horizon === 'weeks' && !(Number.isInteger(weeks) && weeks >= 1 && weeks <= PLAN_LIMITS.weeks)) errors.weeks = `Use 1 to ${PLAN_LIMITS.weeks} weeks.`;
  if (v.horizon === 'until' && !v.until) errors.until = 'Pick an end date.';
  return errors;
}

function aboutErrors(v: IntakeValues): IntakeErrors {
  const errors: IntakeErrors = {};
  const hours = Number(v.weeklyHours);
  if (!(v.weeklyHours.trim() !== '' && hours >= PLAN_LIMITS.minHours && hours <= PLAN_LIMITS.maxHours)) errors.weeklyHours = `Use ${PLAN_LIMITS.minHours} to ${PLAN_LIMITS.maxHours} hours a week.`;
  if (v.days.length === 0) errors.days = 'Pick at least one day.';
  return errors;
}

/** What blocks leaving a step (the server checks everything again). */
export function stepErrors(step: number, v: IntakeValues): IntakeErrors {
  if (step === 0) return directionErrors(v);
  if (step === 1) return aboutErrors(v);
  return {};
}

const STEP_FIELDS: readonly (readonly string[])[] = [['tracks', 'targetLevels', 'weeks', 'until', 'roles'], ['weeklyHours', 'days', 'levelToday', 'currentRole', 'notes'], ['selfRatings']];

/** The step that shows a field named by the server (the last step for anything else). */
export function stepOfField(field: string): number {
  const index = STEP_FIELDS.findIndex((fields) => fields.includes(field.split('.')[0]!));
  return index === -1 ? STEPS.length - 1 : index;
}

/** The body for POST /api/plan. */
export function toInput(v: IntakeValues): IntakeInput {
  const optional = (key: 'levelToday' | 'currentRole' | 'notes') => (v[key].trim() ? { [key]: v[key].trim() } : {});
  return {
    tracks: v.tracks,
    targetLevels: Object.fromEntries(v.tracks.map((t) => [t, v.targetLevels[t]])),
    ...(v.horizon === 'weeks' ? { weeks: Number(v.weeks) } : { until: v.until }),
    weeklyHours: Number(v.weeklyHours),
    days: WEEKDAYS.filter((d) => v.days.includes(d)),
    ...optional('levelToday'), ...optional('currentRole'),
    roles: v.roles,
    selfRatings: v.selfRatings,
    ...optional('notes'),
  };
}
