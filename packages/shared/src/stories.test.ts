import { describe, expect, it } from 'vitest';
import type { Taxonomy } from './content.ts';
import {
  competenciesOf,
  competencyId,
  coverageOf,
  draftFromReport,
  keyPointsOf,
  parseStoryBody,
  renderStoryBody,
  type Story,
  StoryFrontMatterSchema,
  storyFit,
  storyHint,
  StoryInputSchema,
  storiesThatFit,
} from './stories.ts';

function makeStory(overrides: Partial<Story> = {}): Story {
  return {
    slug: 'on-call', title: 'On-call turnaround', notes: '', situation: 'Six-person team.', task: 'Fix reliability.', action: 'Pairing and runbooks.', result: 'Zero missed pages in 60 days.',
    competencies: ['performance'], tracks: ['em'], roles: [], metrics: [], strength: null, lastRehearsed: null, source: 'manual', sourceRef: null, draft: false,
    created: null, updated: null, file: '/lib/stories/on-call.md', ...overrides,
  };
}

const taxonomy: Taxonomy = {
  categories: [
    { id: 'behavioral', name: 'Behavioral', subcategories: [{ id: 'conflict', name: 'Conflict', keywords: [] }, { id: 'ownership', name: 'Ownership', keywords: [] }], keywords: [], rounds: [] },
    { id: 'people-management', name: 'People management', subcategories: [{ id: 'hiring', name: 'Hiring', keywords: [] }, { id: 'performance', name: 'Performance', keywords: [] }], keywords: [], rounds: [] },
    { id: 'coding', name: 'Coding', subcategories: [{ id: 'trees', name: 'Trees', keywords: [] }], keywords: [], rounds: [] },
  ],
} as unknown as Taxonomy;

describe('story front matter', () => {
  it('reads a minimal file with defaults', () => {
    const fm = StoryFrontMatterSchema.parse({ title: 'A story' });
    expect(fm).toMatchObject({ competencies: [], tracks: [], roles: [], metrics: [], source: 'manual' });
  });

  it('names the field of an out-of-range strength', () => {
    const result = StoryFrontMatterSchema.safeParse({ title: 'A', strength: 9 });
    expect(result.success).toBe(false);
    expect(result.error!.issues[0]!.path).toEqual(['strength']);
  });

  it('refuses a repeated competency and a bad rehearsal day', () => {
    expect(StoryFrontMatterSchema.safeParse({ title: 'A', competencies: ['conflict', 'conflict'] }).success).toBe(false);
    expect(StoryFrontMatterSchema.safeParse({ title: 'A', last_rehearsed: 'yesterday' }).error!.issues[0]!.path).toEqual(['last_rehearsed']);
  });

  it('drops blank metrics and refuses too many', () => {
    expect(StoryFrontMatterSchema.parse({ title: 'A', metrics: ['12%', ' '] }).metrics).toEqual(['12%']);
    expect(StoryFrontMatterSchema.safeParse({ title: 'A', metrics: Array.from({ length: 11 }, (_, i) => `m${i}`) }).success).toBe(false);
  });
});

describe('story input', () => {
  it('needs a title and at least one part', () => {
    expect(StoryInputSchema.safeParse({ title: ' ', situation: 'x' }).success).toBe(false);
    const empty = StoryInputSchema.safeParse({ title: 'A' });
    expect(empty.error!.issues[0]!.path).toEqual(['situation']);
    expect(StoryInputSchema.parse({ title: 'A', result: 'Shipped' }).strength).toBeNull();
  });

  it('limits each part to 4,000 characters', () => {
    expect(StoryInputSchema.safeParse({ title: 'A', action: 'x'.repeat(4001) }).error!.issues[0]!.path).toEqual(['action']);
  });
});

describe('story body', () => {
  it('reads notes and the four parts with headings in any case', () => {
    const parts = parseStoryBody('Some notes.\n\n## situation\nTeam of six.\n\n## Task\nFix it.\n\n## ACTION\nPaired.\n### detail\nMore.\n\n## Result\nDone.');
    expect(parts).toEqual({ notes: 'Some notes.', situation: 'Team of six.', task: 'Fix it.', action: 'Paired.\n### detail\nMore.', result: 'Done.' });
  });

  it('leaves missing parts empty and round-trips the rendered body', () => {
    const parts = { notes: '', situation: 'S', task: '', action: 'A', result: 'R' };
    expect(parseStoryBody(renderStoryBody(parts))).toEqual(parts);
    expect(parseStoryBody('Just text').situation).toBe('');
  });

  it('makes value ids from names', () => {
    expect(competencyId('Customer Obsession!')).toBe('customer-obsession');
    expect(competencyId('Écoute')).toBe('ecoute');
  });
});

describe('storyHint', () => {
  it('counts words against 300 and names missing parts', () => {
    const hint = storyHint({ situation: 'one two', task: '', action: 'three', result: 'four', metrics: [] });
    expect(hint).toEqual({ words: 4, target: 300, over: false, missing: ['task'], quantified: false });
  });

  it('counts a metric or a digit in the result as quantified', () => {
    expect(storyHint({ situation: '', task: '', action: '', result: 'cut 40%', metrics: [] }).quantified).toBe(true);
    expect(storyHint({ situation: '', task: '', action: '', result: 'better', metrics: ['p99 down'] }).quantified).toBe(true);
    expect(storyHint({ situation: 'x '.repeat(301), task: '', action: '', result: '', metrics: [] }).over).toBe(true);
  });
});

describe('competenciesOf', () => {
  it('lists behavioral then people-management subcategories, then active roles values', () => {
    const roles = [
      { slug: 'b-co', company: 'Bco', active: true, values: [{ name: 'Customer obsession' }, { name: 'Ownership' }] },
      { slug: 'a-co', company: 'Aco', active: true, values: [{ name: 'Customer Obsession' }] },
      { slug: 'gone', company: 'Gone', active: false, values: [{ name: 'Frugality' }] },
    ];
    const list = competenciesOf(taxonomy, roles);
    expect(list.map((c) => c.id)).toEqual(['conflict', 'ownership', 'hiring', 'performance', 'customer-obsession']);
    expect(list.find((c) => c.id === 'ownership')!.companies).toEqual(['Bco']);
    expect(list.find((c) => c.id === 'customer-obsession')).toMatchObject({ name: 'Customer Obsession', group: 'values', companies: ['Aco', 'Bco'] });
  });
});

describe('storyFit and coverageOf', () => {
  const competencies = competenciesOf(taxonomy, []);

  it('is strong for a complete, quantified, rated story and partial otherwise', () => {
    expect(storyFit(makeStory(), 'performance')).toBe('strong');
    expect(storyFit(makeStory(), 'conflict')).toBeNull();
    expect(storyFit(makeStory({ draft: true }), 'performance')).toBe('partial');
    expect(storyFit(makeStory({ task: ' ' }), 'performance')).toBe('partial');
    expect(storyFit(makeStory({ result: 'It got better.' }), 'performance')).toBe('partial');
    expect(storyFit(makeStory({ result: 'It got better.', metrics: ['MTTR halved'] }), 'performance')).toBe('strong');
    expect(storyFit(makeStory({ strength: 2 }), 'performance')).toBe('partial');
    expect(storyFit(makeStory({ strength: 3 }), 'performance')).toBe('strong');
  });

  it('counts tagged stories per column and calls out gaps and weak competencies', () => {
    const stories = [
      makeStory({ slug: 'a', competencies: ['performance', 'conflict'] }),
      makeStory({ slug: 'b', competencies: ['hiring'], result: '' }),
      makeStory({ slug: 'c', competencies: ['performance', 'unknown'] }),
    ];
    const coverage = coverageOf(stories, competencies);
    const column = (id: string) => coverage.columns.find((c) => c.competency.id === id)!;
    expect(column('performance')).toMatchObject({ count: 2, strong: 2, partial: 0, state: 'covered' });
    expect(column('hiring')).toMatchObject({ count: 1, strong: 0, partial: 1, state: 'weak' });
    expect(column('ownership')).toMatchObject({ count: 0, state: 'gap' });
    expect(coverage.gaps.map((c) => c.id)).toEqual(['ownership']);
    expect(coverage.weak.map((c) => c.id)).toEqual(['hiring']);
    expect(coverageOf(stories, competencies)).toEqual(coverage);
  });

  it('lists every competency as a gap with no stories', () => {
    expect(coverageOf([], competencies).gaps).toHaveLength(4);
  });
});

describe('keyPointsOf', () => {
  it('numbers the filled parts then the metrics, cutting long text', () => {
    const points = keyPointsOf(makeStory({ task: '', metrics: ['0 missed pages'], action: 'a'.repeat(400) }));
    expect(points.map((p) => [p.number, p.label])).toEqual([[1, 'Situation'], [2, 'Action'], [3, 'Result'], [4, 'Metric']]);
    expect(points[1]!.text).toHaveLength(300);
  });
});

describe('draftFromReport', () => {
  const base = {
    question: { title: 'Tell me about a conflict', outline: [{ label: 'Situation', text: 'A launch date fight' }, { label: 'Actions', text: 'Brought data' }, { label: 'Outcome', text: 'Shipped [add: date]' }], answers: ['We disagreed.'] },
    subcategory: 'conflict', track: 'em' as const, role: 'acme-em',
  };

  it('maps STAR labels and synonyms to parts', () => {
    const draft = draftFromReport(base);
    expect(draft).toMatchObject({ title: 'Tell me about a conflict', situation: 'A launch date fight', task: '', action: 'Brought data', result: 'Shipped [add: date]', competencies: ['conflict'], tracks: ['em'], roles: ['acme-em'] });
  });

  it('appends unmatched points to Action with their label and joins duplicates', () => {
    const draft = draftFromReport({ ...base, question: { ...base.question, outline: [{ label: 'Action', text: 'First' }, { label: 'Hook', text: 'Open strong' }, { label: 'Action', text: 'Second' }] } });
    expect(draft.action).toBe('First\n\nSecond\n\nHook: Open strong');
  });

  it('puts the answers in Situation without an outline and leaves out unknown subcategories', () => {
    const draft = draftFromReport({ ...base, subcategory: null, role: null, track: undefined, question: { ...base.question, outline: [] } });
    expect(draft).toMatchObject({ situation: 'We disagreed.', competencies: [], roles: [], tracks: [] });
  });
});

describe('storiesThatFit', () => {
  it('orders strong before partial, then newest rehearsed, then title', () => {
    const stories = [
      makeStory({ slug: 'p', title: 'Partial', result: '' }),
      makeStory({ slug: 's1', title: 'Beta', lastRehearsed: '2026-12-01' }),
      makeStory({ slug: 's2', title: 'Alpha', lastRehearsed: '2026-12-10' }),
      makeStory({ slug: 't', title: 'Tagged', competencies: ['feedback'] }),
      makeStory({ slug: 'x', title: 'Other', competencies: ['hiring'] }),
    ];
    const fits = storiesThatFit(stories, { subcategory: 'performance', tags: ['feedback'] });
    expect(fits.map((f) => [f.slug, f.fit])).toEqual([['s2', 'strong'], ['s1', 'strong'], ['t', 'strong'], ['p', 'partial']]);
  });
});
