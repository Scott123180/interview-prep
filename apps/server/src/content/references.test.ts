import type { Collection, Question, Rubric } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { questionProblems, resolveCollection, rubricProblems } from './references.ts';
import { SCALE_YAML, TAXONOMY_YAML } from './testing.ts';

const taxonomy = parse(TAXONOMY_YAML);
const scale = parse(SCALE_YAML);
const ctx = { taxonomy, scale, rubricIds: new Set(['behavioral']) };
const where = { origin: 'library' as const, path: 'x', file: '/lib/x' };

function question(fields: Partial<Question> = {}): Question {
  return {
    id: 'q',
    title: 'Q',
    text: 'Q?',
    category: 'behavioral',
    subcategory: 'conflict',
    tracks: ['em'],
    levels: [],
    tags: [],
    followUps: [],
    signals: [],
    pitfalls: [],
    references: [],
    source: 'mine',
    ...where,
    ...fields,
  };
}

describe('questionProblems', () => {
  it('accepts a question whose references all exist', () => {
    expect(questionProblems(question({ levels: ['em', 'staff'], rubric: 'behavioral' }), ctx)).toEqual([]);
  });

  it('names an unknown category and lists the known ones', () => {
    const [issue] = questionProblems(question({ category: 'behavioural' }), ctx);

    expect(issue).toMatchObject({ file: '/lib/x', field: 'category', severity: 'error' });
    expect(issue!.message).toBe('Unknown category "behavioural". Known categories: behavioral, coding.');
  });

  it('names a subcategory that is not under the question category', () => {
    const [issue] = questionProblems(question({ subcategory: 'graphs' }), ctx);

    expect(issue).toMatchObject({ field: 'subcategory', message: 'Unknown subcategory "graphs" in category "behavioral". Known subcategories: conflict, failure.' });
  });

  it('names each unknown level by position', () => {
    expect(questionProblems(question({ levels: ['em', 'l6'] }), ctx).map((i) => i.field)).toEqual(['levels.1']);
  });

  it('names an unknown rubric', () => {
    expect(questionProblems(question({ rubric: 'design' }), ctx)[0]).toMatchObject({ field: 'rubric' });
  });
});

describe('rubricProblems', () => {
  const rubric = (fields: Partial<Rubric>): Rubric => ({
    id: 'r',
    name: 'R',
    categories: ['behavioral'],
    dimensions: [{ id: 'd', name: 'D', description: 'x', expectations: { em: 'ok' }, signals: [] }],
    ...where,
    ...fields,
  });

  it('accepts known categories and expectation levels', () => {
    expect(rubricProblems(rubric({}), taxonomy, scale)).toEqual([]);
  });

  it('names an unknown category and an unknown expectation level', () => {
    const problems = rubricProblems(rubric({ categories: ['design'], dimensions: [{ id: 'd', name: 'D', description: 'x', expectations: { l6: 'x' }, signals: [] }] }), taxonomy, scale);

    expect(problems.map((p) => p.field)).toEqual(['categories.0', 'dimensions.0.expectations.l6']);
  });
});

describe('resolveCollection', () => {
  const ids = new Set(['a', 'b']);
  const collection = (fields: Partial<Collection>): Collection => ({ id: 'c', name: 'C', kind: 'hand', ...where, ...fields });

  it('keeps known ids and warns about each unknown one, leaving it out', () => {
    const { collection: resolved, issues } = resolveCollection(collection({ questions: ['a', 'gone', 'b'] }), ids, taxonomy, scale);

    expect(resolved.questions).toEqual(['a', 'b']);
    expect(issues).toEqual([expect.objectContaining({ field: 'questions.1', severity: 'warning' })]);
  });

  it('warns about filter values that match nothing in the taxonomy or scale', () => {
    const { issues } = resolveCollection(collection({ filter: { category: 'behavioral', subcategory: 'graphs', level: 'l6' } }), ids, taxonomy, scale);

    expect(issues.map((i) => [i.field, i.severity])).toEqual([
      ['filter.subcategory', 'warning'],
      ['filter.level', 'warning'],
    ]);
  });

  it('warns about an unknown filter category', () => {
    expect(resolveCollection(collection({ filter: { category: 'nope' } }), ids, taxonomy, scale).issues[0]?.field).toBe('filter.category');
  });
});
