import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { useTempDir } from '../test-helpers.ts';
import { queryQuestions, taxonomyWithCounts, toSummary } from './query.ts';
import { buildSnapshot, type ContentSnapshot } from './snapshot.ts';
import { questionMd, writeBuiltIn, writeTree } from './testing.ts';

const tempDir = useTempDir();
let snapshot: ContentSnapshot;

beforeAll(async () => {
  const dir = await tempDir();
  await writeBuiltIn(join(dir, 'content'), {
    'questions/manager.md': questionMd({ id: 'manager', title: 'Disagree with your manager', tracks: ['em', 'ic'], tags: ['Feedback'], difficulty: 'easy' }),
    'questions/peer.md': questionMd({ id: 'peer', title: 'Peer conflict', tracks: ['ic'], levels: ['staff'], difficulty: 'medium' }, 'A peer rejected your design for a rate limiter.'),
    'questions/failed.md': questionMd({ id: 'failed', subcategory: 'failure', title: 'A project that failed', tracks: ['em'], levels: ['senior_em'] }),
    'questions/graph.md': questionMd({ id: 'graph', category: 'coding', subcategory: 'graphs', title: 'Build order', tags: ['graphs'], difficulty: 'hard' }),
  });
  await writeTree(join(dir, 'library'), {
    'questions/mine.md': questionMd({ id: 'mine', title: 'My own limit question' }, 'How would you LIMIT the RATE of retries?'),
    'collections/loop.yaml': stringify({ name: 'Loop', questions: ['graph', 'manager'] }),
    'collections/ic-only.yaml': stringify({ name: 'IC', kind: 'smart', filter: { track: 'ic' } }),
  });
  snapshot = await buildSnapshot({ builtInDir: join(dir, 'content'), libraryDir: join(dir, 'library') });
});

function ids(query: Parameters<typeof queryQuestions>[1]) {
  const result = queryQuestions(snapshot, query);
  if (!result.ok) throw new Error(result.message);
  return result.questions.map((q) => q.id);
}

describe('queryQuestions', () => {
  it('returns everything in standard order with no filter', () => {
    expect(ids({})).toEqual(['manager', 'mine', 'peer', 'failed', 'graph']);
  });

  it('filters by category and subcategory', () => {
    expect(ids({ category: 'coding' })).toEqual(['graph']);
    expect(ids({ category: 'behavioral', subcategory: 'failure' })).toEqual(['failed']);
  });

  it('filters by track', () => {
    expect(ids({ track: 'em' })).toEqual(['manager', 'mine', 'failed', 'graph']);
  });

  it('matches a level when the question lists it or lists no levels', () => {
    expect(ids({ level: 'staff' })).toEqual(['manager', 'mine', 'peer', 'graph']);
  });

  it('filters by tag ignoring case, by difficulty and by source', () => {
    expect(ids({ tag: 'feedback' })).toEqual(['manager']);
    expect(ids({ difficulty: 'hard' })).toEqual(['graph']);
    expect(ids({ source: 'mine' })).toEqual(['mine']);
  });

  it('searches title, text and tags, requiring every word, ignoring case', () => {
    expect(ids({ q: 'rate limit' })).toEqual(['mine', 'peer']);
    expect(ids({ q: 'GRAPHS' })).toEqual(['graph']);
    expect(ids({ q: 'rate graphs' })).toEqual([]);
    expect(ids({ q: '   ' })).toHaveLength(5);
  });

  it('combines filters', () => {
    expect(ids({ track: 'ic', q: 'limit' })).toEqual(['mine', 'peer']);
  });

  it('lists a hand-made collection in standard order and combines it with other filters', () => {
    expect(ids({ collection: 'loop' })).toEqual(['manager', 'graph']);
    expect(ids({ collection: 'loop', category: 'coding' })).toEqual(['graph']);
  });

  it('applies a saved-filter collection', () => {
    expect(ids({ collection: 'ic-only' })).toEqual(['manager', 'mine', 'peer', 'graph']);
  });

  it('rejects an unknown collection, naming the parameter', () => {
    expect(queryQuestions(snapshot, { collection: 'nope' })).toEqual({ ok: false, field: 'collection', message: 'No collection with id "nope".' });
  });
});

describe('taxonomyWithCounts', () => {
  it('counts questions per category and subcategory, adding up to the total', () => {
    const counted = taxonomyWithCounts(snapshot);

    expect(counted.total).toBe(5);
    expect(counted.categories.map((c) => [c.id, c.questionCount])).toEqual([
      ['behavioral', 4],
      ['coding', 1],
    ]);
    expect(counted.categories[0]!.subcategories.map((s) => [s.id, s.questionCount])).toEqual([
      ['conflict', 3],
      ['failure', 1],
    ]);
  });

  it('leaves the import keywords out of the response', () => {
    const withKeywords: ContentSnapshot = {
      ...snapshot,
      taxonomy: { categories: [{ id: 'behavioral', name: 'Behavioral', keywords: ['story'], subcategories: [{ id: 'conflict', name: 'Conflict', keywords: ['dispute'] }] }] },
    };

    const [category] = taxonomyWithCounts(withKeywords).categories;

    expect(category).not.toHaveProperty('keywords');
    expect(category!.subcategories[0]).not.toHaveProperty('keywords');
  });
});

describe('toSummary', () => {
  it('drops the long fields', () => {
    const summary = toSummary(snapshot.questionsById.get('peer')!);

    expect(summary).not.toHaveProperty('text');
    expect(summary).toMatchObject({ id: 'peer', title: 'Peer conflict', path: 'questions/peer.md' });
  });

  it('drops why, pitfalls and references (032)', () => {
    const question = { ...snapshot.questionsById.get('peer')!, whyAsked: 'Why.', pitfalls: ['P'], references: [{ title: 'T' }] };

    const summary = toSummary(question);

    expect(summary).not.toHaveProperty('whyAsked');
    expect(summary).not.toHaveProperty('pitfalls');
    expect(summary).not.toHaveProperty('references');
  });
});
