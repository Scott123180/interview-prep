import type { Question, QuestionDraft, QuestionSource, Reference } from '@interview-prep/shared';
import { Document, isSeq } from 'yaml';

/** Fields a question file keeps that the form does not edit (FR-019, D-042, D-047). */
export interface KeptFields {
  source: QuestionSource;
  /** Why interviewers ask it, pitfalls and cited sources (032): edited in the file, not the form. */
  whyAsked?: string | undefined;
  pitfalls?: string[] | undefined;
  references?: Reference[] | undefined;
  rubric?: string | undefined;
  starterCode?: string | undefined;
  tests?: { input: string; expected: string }[] | undefined;
  /** Front matter keys the app does not know, from the previous version of a library file. */
  extra?: Record<string, unknown>;
}

/** Every front matter key the app writes itself, in file order (research R1). */
export const KNOWN_KEYS = ['id', 'title', 'category', 'subcategory', 'tracks', 'levels', 'difficulty', 'tags', 'why_asked', 'signals', 'pitfalls', 'follow_ups', 'references', 'source', 'rubric', 'starter_code', 'tests'] as const;
const FLOW_KEYS = ['tracks', 'levels', 'tags'];

const trimList = (items: string[]) => items.map((s) => s.trim()).filter(Boolean);

/** Trim every value; blank list entries and a blank title are dropped. */
export function cleanDraft(draft: QuestionDraft): QuestionDraft {
  const title = draft.title?.trim();
  const { title: _title, ...rest } = draft;
  return {
    ...rest,
    ...(title ? { title } : {}),
    text: draft.text.trim(),
    category: draft.category.trim(),
    subcategory: draft.subcategory.trim(),
    levels: trimList(draft.levels),
    tags: trimList(draft.tags),
    signals: trimList(draft.signals),
    followUps: trimList(draft.followUps),
  };
}

const nonEmpty = <T>(items: T[] | undefined) => (items && items.length > 0 ? items : undefined);

/** The front matter as an ordered object; undefined values are left out when rendered. */
function frontMatter(id: string, d: QuestionDraft, kept: KeptFields): Record<string, unknown> {
  const known: Record<string, unknown> = {
    id,
    title: d.title,
    category: d.category,
    subcategory: d.subcategory,
    tracks: d.tracks,
    levels: nonEmpty(d.levels),
    difficulty: d.difficulty,
    tags: nonEmpty(d.tags),
    why_asked: kept.whyAsked,
    signals: nonEmpty(d.signals),
    pitfalls: nonEmpty(kept.pitfalls),
    follow_ups: nonEmpty(d.followUps),
    references: nonEmpty(kept.references),
    source: kept.source,
    rubric: kept.rubric,
    starter_code: kept.starterCode,
    tests: nonEmpty(kept.tests),
  };
  const extra = Object.entries(kept.extra ?? {}).filter(([key]) => !(KNOWN_KEYS as readonly string[]).includes(key));
  return Object.fromEntries([...Object.entries(known), ...extra].filter(([, value]) => value !== undefined));
}

/** The question file text: YAML front matter in the documented order, then the question text. */
export function renderQuestionFile(id: string, draft: QuestionDraft, kept: KeptFields): string {
  const d = cleanDraft(draft);
  const doc = new Document(frontMatter(id, d, kept));
  for (const key of FLOW_KEYS) {
    const node = doc.get(key, true);
    if (isSeq(node)) node.flow = true;
  }
  const yaml = doc.toString({ flowCollectionPadding: false, lineWidth: 0 });
  return `---\n${yaml}---\n${d.text}\n`;
}

/** The form's values for an existing question. */
export function draftFromQuestion(q: Question): QuestionDraft {
  const draft: QuestionDraft = {
    title: q.title,
    text: q.text,
    category: q.category,
    subcategory: q.subcategory,
    tracks: q.tracks,
    levels: q.levels,
    tags: q.tags,
    signals: q.signals,
    followUps: q.followUps,
  };
  return q.difficulty ? { ...draft, difficulty: q.difficulty } : draft;
}

/** The fields an edit keeps from an existing question (unknown keys are added by the caller). */
export function keptFromQuestion(q: Question, extra: Record<string, unknown> = {}): KeptFields {
  return { source: q.source, whyAsked: q.whyAsked, pitfalls: q.pitfalls, references: q.references, rubric: q.rubric, starterCode: q.starterCode, tests: q.tests, extra };
}
