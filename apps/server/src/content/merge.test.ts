import type { Taxonomy } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { dropDuplicateIds, mergeById, mergeTaxonomy } from './merge.ts';

const item = (id: string, path: string, origin: 'built-in' | 'library' = 'library') => ({ id, path, file: `/root/${path}`, origin });

describe('dropDuplicateIds', () => {
  it('keeps the first file with an id and reports each later one, naming the first', () => {
    const { items, issues } = dropDuplicateIds([item('a', 'a.md'), item('b', 'b.md'), item('a', 'z/a.md')]);

    expect(items.map((i) => i.path)).toEqual(['a.md', 'b.md']);
    expect(issues).toEqual([expect.objectContaining({ file: '/root/z/a.md', field: 'id', message: 'Duplicate id "a": already used by a.md.' })]);
  });
});

describe('mergeById', () => {
  it('lets a library item replace the built-in item with the same id and appends new ones', () => {
    const merged = mergeById([item('a', 'a.md', 'built-in'), item('b', 'b.md', 'built-in')], [item('b', 'mine.md'), item('c', 'c.md')]);

    expect(merged.map((i) => [i.id, i.origin])).toEqual([
      ['a', 'built-in'],
      ['b', 'library'],
      ['c', 'library'],
    ]);
  });
});

describe('mergeTaxonomy', () => {
  const base: Taxonomy = {
    categories: [
      { id: 'behavioral', name: 'Behavioral', subcategories: [{ id: 'conflict', name: 'Conflict' }] },
      { id: 'coding', name: 'Coding', description: 'Algorithms', subcategories: [] },
    ],
  };

  it('adds new subcategories and categories after the built-in ones', () => {
    const merged = mergeTaxonomy(base, {
      categories: [
        { id: 'behavioral', name: 'Behavioral', subcategories: [{ id: 'influence', name: 'Influence' }] },
        { id: 'product-sense', name: 'Product sense', subcategories: [] },
      ],
    });

    expect(merged.categories.map((c) => c.id)).toEqual(['behavioral', 'coding', 'product-sense']);
    expect(merged.categories[0]!.subcategories.map((s) => s.id)).toEqual(['conflict', 'influence']);
  });

  it('lets library names and descriptions win, keeping the built-in description when none is given', () => {
    const merged = mergeTaxonomy(base, {
      categories: [
        { id: 'behavioral', name: 'Stories', description: 'Mine', subcategories: [{ id: 'conflict', name: 'Disagreements' }] },
        { id: 'coding', name: 'Code', subcategories: [] },
      ],
    });

    expect(merged.categories[0]).toMatchObject({ name: 'Stories', description: 'Mine', subcategories: [{ id: 'conflict', name: 'Disagreements' }] });
    expect(merged.categories[1]).toMatchObject({ name: 'Code', description: 'Algorithms' });
  });
});
