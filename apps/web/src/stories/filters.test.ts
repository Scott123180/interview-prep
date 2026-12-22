import { describe, expect, it } from 'vitest';
import { filterParams, filtersOf, filterStories } from './filters.ts';
import { makeStory } from './fixtures.ts';

const stories = [
  makeStory({ slug: 'a', title: 'On-call turnaround', competencies: ['performance'], tracks: ['em'], roles: ['northwind'] }),
  makeStory({ slug: 'b', title: 'Migration', competencies: ['conflict'], tracks: ['ic'], roles: [], result: 'Moved 40 services.' }),
];
const slugs = (f: Parameters<typeof filterStories>[1]) => filterStories(stories, f).map((s) => s.slug);

describe('story filters', () => {
  it('reads and writes the address, ignoring unknown tracks and empty values', () => {
    expect(filtersOf(new URLSearchParams('q=x&track=pm&role=r'))).toEqual({ q: 'x', competency: '', track: '', role: 'r' });
    expect(filterParams({ q: '', competency: 'conflict', track: 'em', role: '' }).toString()).toBe('competency=conflict&track=em');
  });

  it('filters by competency, track and role, and searches the text', () => {
    const none = { q: '', competency: '', track: '' as const, role: '' };
    expect(slugs(none)).toEqual(['a', 'b']);
    expect(slugs({ ...none, competency: 'conflict' })).toEqual(['b']);
    expect(slugs({ ...none, track: 'em' })).toEqual(['a']);
    expect(slugs({ ...none, role: 'northwind' })).toEqual(['a']);
    expect(slugs({ ...none, q: '40 SERVICES' })).toEqual(['b']);
  });
});
