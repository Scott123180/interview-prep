import type { Question, QuestionFilter, QuestionQuery, QuestionSummary, Taxonomy, TaxonomyWithCounts } from '@interview-prep/shared';
import type { ContentSnapshot } from './snapshot.ts';

/** Standard order: taxonomy category index, subcategory index, title, then id. */
export function questionOrder(taxonomy: Taxonomy): (a: Question, b: Question) => number {
  const rank = new Map<string, number>();
  taxonomy.categories.forEach((c, ci) => {
    rank.set(c.id, ci * 1000);
    c.subcategories.forEach((s, si) => rank.set(`${c.id}/${s.id}`, ci * 1000 + si + 1));
  });
  const rankOf = (q: Question) => rank.get(`${q.category}/${q.subcategory}`) ?? rank.get(q.category) ?? Number.MAX_SAFE_INTEGER;
  return (a, b) => rankOf(a) - rankOf(b) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
}

function searchable(question: Question): string {
  return [question.title, question.text, ...question.tags].join('\n').toLowerCase();
}

function matchesSearch(question: Question, q: string | undefined): boolean {
  const words = q?.toLowerCase().split(/\s+/).filter(Boolean) ?? [];
  if (words.length === 0) return true;
  const text = searchable(question);
  return words.every((word) => text.includes(word));
}

/** True when the question passes every filter that is set (search: every word must match). */
export function matchesFilter(question: Question, filter: QuestionFilter): boolean {
  const tag = filter.tag?.toLowerCase();
  return (
    (filter.category === undefined || question.category === filter.category) &&
    (filter.subcategory === undefined || question.subcategory === filter.subcategory) &&
    (filter.track === undefined || question.tracks.includes(filter.track)) &&
    (filter.level === undefined || question.levels.length === 0 || question.levels.includes(filter.level)) &&
    (tag === undefined || question.tags.some((t) => t.toLowerCase() === tag)) &&
    (filter.difficulty === undefined || question.difficulty === filter.difficulty) &&
    (filter.source === undefined || question.source === filter.source) &&
    matchesSearch(question, filter.q)
  );
}

export type QueryResult = { ok: true; questions: Question[] } | { ok: false; field: string; message: string };

/** Questions matching the query, in standard order. A collection narrows the set (ids or its saved filter). */
export function queryQuestions(snapshot: ContentSnapshot, query: QuestionQuery): QueryResult {
  const { collection: collectionId, ...filter } = query;
  let candidates = snapshot.questions;
  if (collectionId !== undefined) {
    const collection = snapshot.collections.find((c) => c.id === collectionId);
    if (!collection) return { ok: false, field: 'collection', message: `No collection with id "${collectionId}".` };
    const ids = new Set(collection.questions ?? []);
    candidates = collection.filter ? candidates.filter((q) => matchesFilter(q, collection.filter!)) : candidates.filter((q) => ids.has(q.id));
  }
  return { ok: true, questions: candidates.filter((q) => matchesFilter(q, filter)) };
}

export function taxonomyWithCounts(snapshot: ContentSnapshot): TaxonomyWithCounts {
  const counts = new Map<string, number>();
  const bump = (key: string) => counts.set(key, (counts.get(key) ?? 0) + 1);
  for (const q of snapshot.questions) {
    bump(q.category);
    bump(`${q.category}/${q.subcategory}`);
  }
  // Keywords only feed the import's category guess (D-056); they are not part of the API.
  const categories = snapshot.taxonomy.categories.map(({ keywords: _k, ...c }) => ({
    ...c,
    questionCount: counts.get(c.id) ?? 0,
    subcategories: c.subcategories.map(({ keywords: _sk, ...s }) => ({ ...s, questionCount: counts.get(`${c.id}/${s.id}`) ?? 0 })),
  }));
  return { total: snapshot.questions.length, categories };
}

export function toSummary(question: Question): QuestionSummary {
  const { text: _text, followUps: _followUps, signals: _signals, whyAsked: _whyAsked, pitfalls: _pitfalls, references: _references, rubric: _rubric, starterCode: _starterCode, tests: _tests, coding: _coding, ...summary } = question;
  return summary;
}
