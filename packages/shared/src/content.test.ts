import { describe, expect, it } from 'vitest';
import {
  CollectionFileSchema,
  EntityIdSchema,
  LevelIdSchema,
  PersonaFrontMatterSchema,
  QuestionFrontMatterSchema,
  RubricFileSchema,
  ScaleFileSchema,
  TaxonomyFileSchema,
} from './content.ts';

const level = (id: string) => ({ id, name: id, summary: `Bar for ${id}.` });
const validScale = {
  tracks: {
    em: { name: 'Engineering manager', levels: [level('em'), level('senior_em')] },
    ic: { name: 'Individual contributor', levels: [level('senior'), level('staff')] },
  },
};

function paths(result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) {
  return result.error?.issues.map((i) => i.path.join('.')) ?? [];
}

describe('ids', () => {
  it('accepts lowercase words joined by single hyphens as entity ids', () => {
    expect(EntityIdSchema.safeParse('people-underperformer').success).toBe(true);
    expect(EntityIdSchema.safeParse('design-2-cache').success).toBe(true);
  });

  it('rejects capitals, spaces, underscores and doubled hyphens in entity ids', () => {
    for (const bad of ['People', 'a b', 'a_b', 'a--b', '-a', '']) expect(EntityIdSchema.safeParse(bad).success).toBe(false);
  });

  it('accepts underscore-joined level ids like senior_em and rejects hyphens', () => {
    expect(LevelIdSchema.safeParse('senior_em').success).toBe(true);
    expect(LevelIdSchema.safeParse('senior-em').success).toBe(false);
  });
});

describe('QuestionFrontMatterSchema', () => {
  it('fills defaults: both tracks, any level, empty lists', () => {
    const parsed = QuestionFrontMatterSchema.parse({ category: 'behavioral', subcategory: 'conflict' });

    expect(parsed).toMatchObject({ tracks: ['em', 'ic'], levels: [], tags: [], follow_ups: [], signals: [] });
  });

  it('requires category and subcategory', () => {
    expect(paths(QuestionFrontMatterSchema.safeParse({}))).toEqual(['category', 'subcategory']);
  });

  it('rejects a track outside em and ic, naming its position', () => {
    expect(paths(QuestionFrontMatterSchema.safeParse({ category: 'a', subcategory: 'b', tracks: ['manager'] }))).toEqual(['tracks.0']);
  });

  it('rejects duplicate tracks and an empty track list', () => {
    expect(QuestionFrontMatterSchema.safeParse({ category: 'a', subcategory: 'b', tracks: ['em', 'em'] }).success).toBe(false);
    expect(QuestionFrontMatterSchema.safeParse({ category: 'a', subcategory: 'b', tracks: [] }).success).toBe(false);
  });

  it('checks difficulty, source, level ids and rubric id formats', () => {
    const result = QuestionFrontMatterSchema.safeParse({
      category: 'a',
      subcategory: 'b',
      difficulty: 'brutal',
      source: 'web',
      levels: ['Senior EM'],
      rubric: 'Bad Id',
    });

    expect(paths(result)).toEqual(['levels.0', 'difficulty', 'rubric', 'source']);
  });

  it('accepts coding fields starter_code and tests', () => {
    const parsed = QuestionFrontMatterSchema.parse({
      category: 'coding',
      subcategory: 'intervals',
      starter_code: 'def merge(intervals):\n    pass\n',
      tests: [{ input: '[[1,3],[2,4]]', expected: '[[1,4]]' }],
    });

    expect(parsed.tests).toHaveLength(1);
  });

  it('ignores unknown keys instead of failing', () => {
    const parsed = QuestionFrontMatterSchema.parse({ category: 'a', subcategory: 'b', aliases: ['x'] });

    expect(parsed).not.toHaveProperty('aliases');
  });
});

describe('QuestionFrontMatterSchema research fields (032)', () => {
  const base = { category: 'behavioral', subcategory: 'growth' };

  it('defaults pitfalls and references to empty lists and leaves why_asked out', () => {
    const parsed = QuestionFrontMatterSchema.parse(base);

    expect(parsed.pitfalls).toEqual([]);
    expect(parsed.references).toEqual([]);
    expect(parsed.why_asked).toBeUndefined();
  });

  it('accepts why_asked, pitfalls and a book and a web reference', () => {
    const references = [
      { title: 'The Manager’s Path', author: 'Camille Fournier', publisher: 'O’Reilly Media', year: 2017 },
      { title: 'Interviewing at senior levels', author: 'Lara Hogan', url: 'https://larahogan.me/blog/interviewing-at-senior-levels/', accessed: '2026-12-31' },
    ];

    const parsed = QuestionFrontMatterSchema.parse({ ...base, why_asked: 'To see self-awareness.', pitfalls: ['Picks a fake weakness'], references });

    expect(parsed).toMatchObject({ why_asked: 'To see self-awareness.', pitfalls: ['Picks a fake weakness'], references });
  });

  it('rejects an empty why_asked and blank pitfalls', () => {
    expect(paths(QuestionFrontMatterSchema.safeParse({ ...base, why_asked: ' ', pitfalls: [''] }))).toEqual(['why_asked', 'pitfalls.0']);
  });

  it('names the field of each bad reference value', () => {
    const references = [{ author: 'No title' }, { title: 'T', url: 'ftp://x.example/a' }, { title: 'T', accessed: 'Dec 31 2026' }, { title: 'T', year: 1500 }, { title: 'T', publisher: '' }];

    expect(paths(QuestionFrontMatterSchema.safeParse({ ...base, references }))).toEqual(['references.0.title', 'references.1.url', 'references.2.accessed', 'references.3.year', 'references.4.publisher']);
  });

  it('rejects an accessed date that is not a calendar day', () => {
    expect(paths(QuestionFrontMatterSchema.safeParse({ ...base, references: [{ title: 'T', accessed: '2026-13-45' }] }))).toEqual(['references.0.accessed']);
  });
});

describe('TaxonomyFileSchema', () => {
  it('parses categories with ordered subcategories', () => {
    const parsed = TaxonomyFileSchema.parse({
      categories: [{ id: 'behavioral', name: 'Behavioral', subcategories: [{ id: 'conflict', name: 'Conflict' }] }],
    });

    expect(parsed.categories[0]?.subcategories[0]?.name).toBe('Conflict');
  });

  it('reports a duplicate category id and a duplicate subcategory id where they occur', () => {
    const result = TaxonomyFileSchema.safeParse({
      categories: [
        { id: 'a', name: 'A', subcategories: [{ id: 'x', name: 'X' }, { id: 'x', name: 'X2' }] },
        { id: 'a', name: 'A again' },
      ],
    });

    expect(paths(result).sort()).toEqual(['categories.0.subcategories.1.id', 'categories.1.id']);
  });
});

describe('ScaleFileSchema', () => {
  it('parses the em and ic tracks', () => {
    expect(ScaleFileSchema.parse(validScale).tracks.em.levels.map((l) => l.id)).toEqual(['em', 'senior_em']);
  });

  it('requires both tracks and at least one level each', () => {
    const result = ScaleFileSchema.safeParse({ tracks: { em: { name: 'EM', levels: [] } } });

    expect(paths(result)).toEqual(['tracks.em.levels', 'tracks.ic']);
  });

  it('rejects a level id used in both tracks', () => {
    const scale: typeof validScale = JSON.parse(JSON.stringify(validScale));
    scale.tracks.ic.levels[0] = level('em');

    expect(paths(ScaleFileSchema.safeParse(scale))).toEqual(['tracks.ic.levels.0.id']);
  });
});

describe('ScaleFileSchema standard loops (023)', () => {
  const withLoop = (loop: unknown) => ({ tracks: { ...validScale.tracks, em: { ...validScale.tracks.em, loop } } });

  it('parses an optional standard loop per track', () => {
    const loop = [{ name: 'Recruiter screen', type: 'open-ended', persona: 'friendly-recruiter' }, { name: 'Behavioral', type: 'behavioral' }];
    expect(ScaleFileSchema.parse(withLoop(loop)).tracks.em.loop).toEqual(loop);
    expect(ScaleFileSchema.parse(validScale).tracks.ic.loop).toBeUndefined();
  });

  it('names the field of an empty, too long or malformed loop', () => {
    expect(paths(ScaleFileSchema.safeParse(withLoop([])))).toEqual(['tracks.em.loop']);
    expect(paths(ScaleFileSchema.safeParse(withLoop(Array.from({ length: 9 }, () => ({ name: 'B', type: 'behavioral' })))))).toEqual(['tracks.em.loop']);
    expect(paths(ScaleFileSchema.safeParse(withLoop([{ name: '', type: 'Behavioral' }])))).toEqual(['tracks.em.loop.0.name', 'tracks.em.loop.0.type']);
  });
});

describe('RubricFileSchema', () => {
  it('needs at least one category and one dimension', () => {
    expect(paths(RubricFileSchema.safeParse({ name: 'R', categories: [], dimensions: [] }))).toEqual(['categories', 'dimensions']);
  });

  it('accepts per-level expectations keyed by level id', () => {
    const parsed = RubricFileSchema.parse({
      name: 'Behavioral',
      categories: ['behavioral'],
      dimensions: [{ id: 'structure', name: 'Structure', description: 'STAR', expectations: { senior_em: 'Crisp.' } }],
    });

    expect(parsed.dimensions[0]?.expectations).toEqual({ senior_em: 'Crisp.' });
  });

  it('accepts the tracks it serves and observable signals per dimension, defaulting signals to none', () => {
    const parsed = RubricFileSchema.parse({
      name: 'Behavioral',
      categories: ['behavioral'],
      tracks: ['em'],
      dimensions: [
        { id: 'structure', name: 'Structure', description: 'STAR', signals: ['States the result'] },
        { id: 'ownership', name: 'Ownership', description: 'I, not we' },
      ],
    });

    expect(parsed.tracks).toEqual(['em']);
    expect(parsed.dimensions.map((d) => d.signals)).toEqual([['States the result'], []]);
  });

  it('rejects an unknown track', () => {
    const result = RubricFileSchema.safeParse({ name: 'R', categories: ['behavioral'], tracks: ['pm'], dimensions: [{ id: 'a', name: 'A', description: 'A' }] });

    expect(paths(result)).toEqual(['tracks.0']);
  });
});

describe('PersonaFrontMatterSchema', () => {
  it('reads an optional small-talk style (028)', () => {
    expect(PersonaFrontMatterSchema.parse({ name: 'Recruiter', kind: 'interviewer', small_talk: 'Chatty and warm.' }).small_talk).toBe('Chatty and warm.');
    expect(PersonaFrontMatterSchema.parse({ name: 'Recruiter', kind: 'interviewer' }).small_talk).toBeUndefined();
  });

  it('defaults pushback to medium and requires a known kind', () => {
    expect(PersonaFrontMatterSchema.parse({ name: 'Bar raiser', kind: 'interviewer' }).pushback).toBe('medium');
    expect(paths(PersonaFrontMatterSchema.safeParse({ name: 'X', kind: 'judge' }))).toEqual(['kind']);
  });
});

describe('CollectionFileSchema', () => {
  it('accepts a hand-made list of ids and defaults the kind to hand', () => {
    expect(CollectionFileSchema.parse({ name: 'Loop', questions: ['a', 'b'] })).toMatchObject({ kind: 'hand', questions: ['a', 'b'] });
  });

  it('accepts a saved filter', () => {
    expect(CollectionFileSchema.parse({ name: 'IC design', kind: 'smart', filter: { category: 'system-design', track: 'ic' } }).filter).toEqual({
      category: 'system-design',
      track: 'ic',
    });
  });

  it('rejects a collection with neither questions nor filter', () => {
    expect(paths(CollectionFileSchema.safeParse({ name: 'Empty' }))).toEqual(['questions']);
  });

  it('rejects a collection with both questions and filter', () => {
    expect(paths(CollectionFileSchema.safeParse({ name: 'Both', questions: [], filter: {} }))).toEqual(['filter']);
  });
});

describe('round words (011)', () => {
  it('reads optional rounds on categories and personas', () => {
    const taxonomy = TaxonomyFileSchema.parse({ categories: [{ id: 'behavioral', name: 'Behavioral', rounds: ['values'] }] });
    expect(taxonomy.categories[0]!.rounds).toEqual(['values']);
    expect(PersonaFrontMatterSchema.parse({ name: 'Hiring manager', kind: 'interviewer', rounds: ['manager'] }).rounds).toEqual(['manager']);
  });
});
