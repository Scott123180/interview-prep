import { STAR_LABELS, STAR_PARTS, type StarPart, type Story, type StoryInputDraft, type StoryInputFields, StoryInputSchema, storyHint, type Track } from '@interview-prep/shared';

/** The story editor's values: text fields as strings, metrics one per line, strength "" or "1"–"5". */
export interface StoryForm {
  title: string;
  notes: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  competencies: string[];
  tracks: Track[];
  roles: string[];
  metrics: string;
  strength: string;
}

export function emptyForm(competency?: string | null): StoryForm {
  return { title: '', notes: '', situation: '', task: '', action: '', result: '', competencies: competency ? [competency] : [], tracks: [], roles: [], metrics: '', strength: '' };
}

/** A saved story or a prefill as form values. */
export function formOf(s: Story | StoryInputFields): StoryForm {
  return {
    title: s.title, notes: s.notes, situation: s.situation, task: s.task, action: s.action, result: s.result,
    competencies: [...s.competencies], tracks: [...s.tracks], roles: [...s.roles], metrics: s.metrics.join('\n'), strength: s.strength === null ? '' : String(s.strength),
  };
}

/** The request body. */
export function toInput(f: StoryForm): StoryInputDraft {
  return {
    title: f.title, notes: f.notes, situation: f.situation, task: f.task, action: f.action, result: f.result,
    competencies: f.competencies, tracks: f.tracks, roles: f.roles, metrics: f.metrics.split('\n').map((m) => m.trim()).filter(Boolean), strength: f.strength === '' ? null : Number(f.strength),
  };
}

/** Field → message, checked with the server's rules. */
export function formErrors(f: StoryForm): Record<string, string> {
  const parsed = StoryInputSchema.safeParse(toInput(f));
  if (parsed.success) return {};
  return Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0] ?? 'form'), i.message]).reverse());
}

/** Server field errors (`input.title` or `title`) by form field. */
export const serverErrors = (fields: { field: string; message: string }[] | undefined) =>
  Object.fromEntries((fields ?? []).map((f) => [f.field.replace(/^input\./, '').split('.')[0]!, f.message]));

export const sameForm = (a: StoryForm, b: StoryForm) => JSON.stringify(a) === JSON.stringify(b);

const missingText = (parts: StarPart[]) => `Missing: ${parts.map((p) => STAR_LABELS[p]).join(', ')}`;

/** The live length and clarity hint (FR-009): words against a two-minute telling, missing parts, no number. */
export function hintLines(f: StoryForm): string[] {
  const hint = storyHint({ ...f, metrics: toInput(f).metrics ?? [] });
  const length = `${hint.words} ${hint.words === 1 ? 'word' : 'words'} · aim for about ${hint.target} (two minutes)${hint.over ? ' · trim it' : ''}`;
  const filled = STAR_PARTS.some((p) => f[p].trim() !== '');
  if (!filled) return [length];
  return [
    length,
    ...(hint.missing.length > 0 ? [missingText(hint.missing)] : []),
    ...(!hint.quantified ? ['Add a number to the result or a metric'] : []),
    ...(f.competencies.length === 0 ? ['Tag at least one competency'] : []),
  ];
}
