import type { Difficulty, FieldError, Question, QuestionDraft, TaxonomyWithCounts, Track } from '@interview-prep/shared';

/** The add/edit form's values, as typed (lists are text until saved). */
export interface FormValues {
  title: string;
  text: string;
  category: string;
  subcategory: string;
  tracks: Track[];
  levels: string[];
  difficulty: '' | Difficulty;
  tags: string;
  signals: string;
  followUps: string;
}

export type FieldName = Exclude<keyof FormValues, never>;
export type Errors = Partial<Record<FieldName | 'form', string>>;

/** Form fields in screen order, for focusing the first invalid one. */
export const FIELD_ORDER: FieldName[] = ['title', 'text', 'category', 'subcategory', 'tracks', 'levels', 'difficulty', 'tags', 'signals', 'followUps'];

const lines = (text: string) => text.split('\n').map((s) => s.trim()).filter(Boolean);

export function toDraft(v: FormValues): QuestionDraft {
  const draft: QuestionDraft = {
    title: v.title.trim(),
    text: v.text.trim(),
    category: v.category,
    subcategory: v.subcategory,
    tracks: v.tracks,
    levels: v.levels,
    tags: v.tags.split(',').map((s) => s.trim()).filter(Boolean),
    signals: lines(v.signals),
    followUps: lines(v.followUps),
  };
  return v.difficulty ? { ...draft, difficulty: v.difficulty } : draft;
}

export function fromQuestion(q: Question): FormValues {
  return {
    title: q.title,
    text: q.text,
    category: q.category,
    subcategory: q.subcategory,
    tracks: [...q.tracks],
    levels: [...q.levels],
    difficulty: q.difficulty ?? '',
    tags: q.tags.join(', '),
    signals: q.signals.join('\n'),
    followUps: q.followUps.join('\n'),
  };
}

/** Empty values in the given category and subcategory when they exist, else the first ones. */
export function emptyValues(taxonomy: TaxonomyWithCounts, category?: string | null, subcategory?: string | null): FormValues {
  const c = taxonomy.categories.find((x) => x.id === category) ?? taxonomy.categories[0];
  const s = c?.subcategories.find((x) => x.id === subcategory) ?? c?.subcategories[0];
  return { title: '', text: '', category: c?.id ?? '', subcategory: s?.id ?? '', tracks: ['em', 'ic'], levels: [], difficulty: '', tags: '', signals: '', followUps: '' };
}

/** Problems the form can see before asking the server (the server checks everything again). */
export function clientErrors(v: FormValues): Errors {
  const errors: Errors = {};
  if (!v.text.trim()) errors.text = 'Write the question: the text the interviewer asks.';
  if (!v.category) errors.category = 'Choose a category.';
  if (!v.subcategory) errors.subcategory = 'Choose a subcategory.';
  if (v.tracks.length === 0) errors.tracks = 'Choose at least one track.';
  return errors;
}

/** Server field errors keyed by form field; unknown fields go to the form as a whole. */
export function serverErrors(fields: readonly FieldError[]): Errors {
  const errors: Errors = {};
  for (const { field, message } of fields) {
    const key = (FIELD_ORDER as string[]).includes(field) ? (field as FieldName) : 'form';
    errors[key] = errors[key] ? `${errors[key]} ${message}` : message;
  }
  return errors;
}

export const firstInvalid = (errors: Errors) => FIELD_ORDER.find((f) => errors[f] !== undefined);
