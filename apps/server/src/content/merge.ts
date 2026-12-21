import type { Category, LoadIssue, Taxonomy } from '@interview-prep/shared';
import { type FileRef, fileIssue } from './issues.ts';

/** Merge rules (research R5, D-029). */

export interface Identified extends FileRef {
  id: string;
}

/** Keep the first item per id (items arrive in path order); each later one is an error naming the first. */
export function dropDuplicateIds<T extends Identified>(items: readonly T[]): { items: T[]; issues: LoadIssue[] } {
  const first = new Map<string, T>();
  const issues: LoadIssue[] = [];
  for (const item of items) {
    const earlier = first.get(item.id);
    if (earlier) issues.push(fileIssue(item, 'id', `Duplicate id "${item.id}": already used by ${earlier.path}.`));
    else first.set(item.id, item);
  }
  return { items: [...first.values()], issues };
}

/** Built-in items in order, each replaced by a library item with the same id; new library items appended. */
export function mergeById<T extends { id: string }>(builtIn: readonly T[], library: readonly T[]): T[] {
  const merged = new Map<string, T>();
  for (const item of [...builtIn, ...library]) merged.set(item.id, item);
  return [...merged.values()];
}

function mergeCategory(base: Category, extra: Category): Category {
  return {
    ...base,
    name: extra.name,
    description: extra.description ?? base.description,
    subcategories: mergeById(base.subcategories, extra.subcategories),
  };
}

/** The library taxonomy extends the built-in one: merged by id, library names win, new entries appended. */
export function mergeTaxonomy(base: Taxonomy, extra: Taxonomy): Taxonomy {
  const merged = new Map(base.categories.map((c) => [c.id, c]));
  for (const category of extra.categories) {
    const existing = merged.get(category.id);
    merged.set(category.id, existing ? mergeCategory(existing, category) : category);
  }
  return { categories: [...merged.values()] };
}
