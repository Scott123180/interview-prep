import type { FieldError, Role, Stage, Track } from '@interview-prep/shared';

/** The Add/Edit role form as typed (contracts/ui.md). */
export interface RoundRow { name: string; date: string; done: boolean }
export interface ContactRow { name: string; relation: string; email: string }
export interface LinkRow { label: string; url: string }

export interface RoleFormValues {
  company: string;
  title: string;
  track: '' | Track;
  levelName: string;
  stage: Stage;
  applied: string;
  nextDate: string;
  nextLabel: string;
  rounds: RoundRow[];
  contacts: ContactRow[];
  links: LinkRow[];
  jobDescription: string;
  notes: string;
  lesson: string;
}

/** Errors keyed by field name or row path (`rounds.0.date`). */
export type RoleFormErrors = Record<string, string>;

export const fieldId = (path: string) => `role-${path.replace(/\./g, '-')}`;

export function emptyValues(): RoleFormValues {
  return { company: '', title: '', track: '', levelName: '', stage: 'researching', applied: '', nextDate: '', nextLabel: '', rounds: [], contacts: [], links: [], jobDescription: '', notes: '', lesson: '' };
}

export function fromRole(r: Role): RoleFormValues {
  return {
    company: r.company, title: r.title, track: r.track, levelName: r.levelName ?? '', stage: r.stage, applied: r.applied ?? '',
    nextDate: r.next?.date ?? '', nextLabel: r.next?.label ?? '',
    rounds: r.rounds.map((x) => ({ name: x.name, date: x.date ?? '', done: x.done })),
    contacts: r.contacts.map((x) => ({ name: x.name, relation: x.relation ?? '', email: x.email ?? '' })),
    links: r.links.map((x) => ({ ...x })),
    jobDescription: r.jobDescription ?? '', notes: r.notes ?? '', lesson: r.lesson ?? '',
  };
}

const filled = (row: object) => Object.values(row).some((v) => typeof v === 'string' && v.trim() !== '');
const trimRow = <T extends object>(row: T): T => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])) as T;

/** The values without blank rows, so server errors like `contacts.0.email` name the row the form shows. */
export function withoutBlankRows(v: RoleFormValues): RoleFormValues {
  return { ...v, rounds: v.rounds.filter(filled), contacts: v.contacts.filter(filled), links: v.links.filter(filled) };
}

/** The body for POST/PUT /api/roles; blank values mean "not given" on the server. */
export function toInput(v: RoleFormValues) {
  const next = v.nextDate.trim() || v.nextLabel.trim() ? { next: { date: v.nextDate.trim(), label: v.nextLabel.trim() } } : {};
  return {
    company: v.company.trim(), title: v.title.trim(), track: v.track, levelName: v.levelName.trim(), stage: v.stage, applied: v.applied.trim(), ...next,
    rounds: v.rounds.filter(filled).map(trimRow), contacts: v.contacts.filter(filled).map(trimRow), links: v.links.filter(filled).map(trimRow),
    jobDescription: v.jobDescription.trim(), notes: v.notes.trim(), lesson: v.lesson.trim(),
  };
}

/** Checks the browser can make before saving; the server checks everything again. */
export function clientErrors(v: RoleFormValues): RoleFormErrors {
  const errors: RoleFormErrors = {};
  if (!v.company.trim()) errors.company = 'Enter the company.';
  if (!v.title.trim()) errors.title = 'Enter the job title.';
  if (!v.track) errors.track = 'Choose EM or IC.';
  if (v.nextDate.trim() && !v.nextLabel.trim()) errors.nextLabel = 'Say what happens on that date.';
  if (!v.nextDate.trim() && v.nextLabel.trim()) errors.nextDate = 'Give the date.';
  return errors;
}

/** Server field errors keyed for the form (`next.*` shows under the next date). */
export function serverErrors(fields: readonly FieldError[]): RoleFormErrors {
  return Object.fromEntries(fields.map((f) => [f.field === 'next' || f.field === 'next.date' ? 'nextDate' : f.field === 'next.label' ? 'nextLabel' : f.field, f.message]));
}

/** Fields in screen order, for focusing the first invalid one. */
export const FIELD_ORDER = ['company', 'title', 'track', 'levelName', 'stage', 'applied', 'nextDate', 'nextLabel'];
export const firstInvalid = (errors: RoleFormErrors) => FIELD_ORDER.find((f) => errors[f]) ?? Object.keys(errors)[0];
