import type { TaxonomyWithCounts } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { apiQuery, breadcrumb, categoryLabel, parseView, viewParams } from './bankView.ts';

const taxonomy: TaxonomyWithCounts = {
  total: 3,
  categories: [{ id: 'people-management', name: 'People management', questionCount: 3, subcategories: [{ id: 'performance', name: 'Performance', questionCount: 2 }] }],
};
const collections = [{ id: 'loop', name: 'Northwind loop' }];

const view = (query: string) => parseView(new URLSearchParams(query));

describe('parseView', () => {
  it('defaults to the Categories tab and all questions', () => {
    expect(view('')).toEqual({ tab: 'categories' });
  });

  it('reads the tab, filters, collection and search', () => {
    expect(view('tab=collections&collection=loop')).toEqual({ tab: 'collections', collection: 'loop' });
    expect(view('category=a&subcategory=b')).toEqual({ tab: 'categories', category: 'a', subcategory: 'b' });
  });

  it('lets a search replace the filters, and a collection replace the category', () => {
    expect(view('q=dead&category=a&collection=loop')).toEqual({ tab: 'categories', q: 'dead' });
    expect(view('collection=loop&category=a')).toEqual({ tab: 'categories', collection: 'loop' });
  });

  it('ignores blank values and a subcategory without its category', () => {
    expect(view('q=%20%20&subcategory=b&tab=other')).toEqual({ tab: 'categories' });
  });
});

describe('viewParams', () => {
  it('writes only what is set, leaving out the default tab', () => {
    expect(viewParams({ tab: 'categories', category: 'a', subcategory: 'b' }).toString()).toBe('category=a&subcategory=b');
    expect(viewParams({ tab: 'collections', collection: 'smart:never-practiced' }).toString()).toBe('tab=collections&collection=smart%3Anever-practiced');
  });
});

describe('apiQuery', () => {
  it('asks the API for the view', () => {
    expect(apiQuery({ tab: 'categories' })).toEqual({});
    expect(apiQuery({ tab: 'categories', q: 'dead' })).toEqual({ q: 'dead' });
    expect(apiQuery({ tab: 'collections', collection: 'loop' })).toEqual({ collection: 'loop' });
    expect(apiQuery({ tab: 'categories', category: 'a', subcategory: 'b' })).toEqual({ category: 'a', subcategory: 'b' });
  });
});

describe('breadcrumb', () => {
  it('names each kind of view', () => {
    expect(breadcrumb({ tab: 'categories' }, taxonomy, collections)).toBe('All questions');
    expect(breadcrumb({ tab: 'categories', category: 'people-management' }, taxonomy, collections)).toBe('People management');
    expect(breadcrumb({ tab: 'categories', category: 'people-management', subcategory: 'performance' }, taxonomy, collections)).toBe('People management › Performance');
    expect(breadcrumb({ tab: 'collections', collection: 'loop' }, taxonomy, collections)).toBe('Collections › Northwind loop');
    expect(breadcrumb({ tab: 'categories', q: 'dead line' }, taxonomy, collections)).toBe('Search: "dead line"');
  });

  it('falls back to ids it cannot name', () => {
    expect(breadcrumb({ tab: 'categories', category: 'x', subcategory: 'y' }, undefined, [])).toBe('x › y');
    expect(breadcrumb({ tab: 'collections', collection: 'gone' }, taxonomy, [])).toBe('Collections › gone');
  });
});

describe('categoryLabel', () => {
  it('names a question category and subcategory', () => {
    expect(categoryLabel(taxonomy, 'people-management', 'performance')).toBe('People management › Performance');
    expect(categoryLabel(undefined, 'a', 'b')).toBe('a › b');
  });
});
