import { type Collection, type LoadIssue, type Question, type Rubric, type Scale, type Taxonomy, Tracks } from '@interview-prep/shared';
import { type FileRef, fileIssue } from './issues.ts';

/** Cross-file reference checks, run after the taxonomy, scale and rubrics are merged (FR-014). */

export interface ReferenceContext {
  taxonomy: Taxonomy;
  scale: Scale;
  rubricIds: ReadonlySet<string>;
}

export function levelIds(scale: Scale): string[] {
  return Tracks.flatMap((track) => scale.tracks[track].levels.map((level) => level.id));
}

const listOr = (ids: readonly string[], none: string) => (ids.length > 0 ? ids.join(', ') : none);

/** Problems with a category/subcategory pair, on the given field names. */
function categoryProblems(ref: FileRef, taxonomy: Taxonomy, value: { category?: string | undefined; subcategory?: string | undefined }, fields: [string, string], severity: LoadIssue['severity']): LoadIssue[] {
  if (value.category === undefined) return [];
  const category = taxonomy.categories.find((c) => c.id === value.category);
  if (!category) {
    const known = listOr(taxonomy.categories.map((c) => c.id), 'none');
    return [fileIssue(ref, fields[0], `Unknown category "${value.category}". Known categories: ${known}.`, severity)];
  }
  if (value.subcategory === undefined || category.subcategories.some((s) => s.id === value.subcategory)) return [];
  const known = listOr(category.subcategories.map((s) => s.id), 'none');
  return [fileIssue(ref, fields[1], `Unknown subcategory "${value.subcategory}" in category "${category.id}". Known subcategories: ${known}.`, severity)];
}

function unknownLevel(ref: FileRef, field: string, level: string, known: string[], severity: LoadIssue['severity'] = 'error'): LoadIssue {
  return fileIssue(ref, field, `Unknown level "${level}". Levels on the scale: ${known.join(', ')}.`, severity);
}

export function questionProblems(question: Question, ctx: ReferenceContext): LoadIssue[] {
  const known = levelIds(ctx.scale);
  const issues = categoryProblems(question, ctx.taxonomy, question, ['category', 'subcategory'], 'error');
  question.levels.forEach((level, i) => {
    if (!known.includes(level)) issues.push(unknownLevel(question, `levels.${i}`, level, known));
  });
  if (question.rubric !== undefined && !ctx.rubricIds.has(question.rubric)) {
    issues.push(fileIssue(question, 'rubric', `Unknown rubric "${question.rubric}". Known rubrics: ${listOr([...ctx.rubricIds], 'none')}.`));
  }
  return issues;
}

export function rubricProblems(rubric: Rubric, taxonomy: Taxonomy, scale: Scale): LoadIssue[] {
  const known = levelIds(scale);
  const issues = rubric.categories.flatMap((category, i) => categoryProblems(rubric, taxonomy, { category }, [`categories.${i}`, ''], 'error'));
  rubric.dimensions.forEach((dimension, i) => {
    for (const level of Object.keys(dimension.expectations ?? {})) {
      if (!known.includes(level)) issues.push(unknownLevel(rubric, `dimensions.${i}.expectations.${level}`, level, known));
    }
  });
  return issues;
}

/** Drop unknown question ids and flag filter values that match nothing; all warnings, the collection stays. */
export function resolveCollection(collection: Collection, questionIds: ReadonlySet<string>, taxonomy: Taxonomy, scale: Scale): { collection: Collection; issues: LoadIssue[] } {
  const issues: LoadIssue[] = [];
  const questions = collection.questions?.filter((id, i) => {
    if (!questionIds.has(id)) issues.push(fileIssue(collection, `questions.${i}`, `No question with id "${id}"; it is left out of the collection.`, 'warning'));
    return questionIds.has(id);
  });
  const filter = collection.filter;
  if (filter) {
    issues.push(...categoryProblems(collection, taxonomy, filter, ['filter.category', 'filter.subcategory'], 'warning'));
    const known = levelIds(scale);
    if (filter.level !== undefined && !known.includes(filter.level)) issues.push(unknownLevel(collection, 'filter.level', filter.level, known, 'warning'));
  }
  return { collection: questions ? { ...collection, questions } : collection, issues };
}
