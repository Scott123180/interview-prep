import { join } from 'node:path';
import {
  ApiErrorSchema,
  ContentIssuesSchema,
  PersonaListSchema,
  QuestionListSchema,
  QuestionSchema,
  ScaleFileSchema,
  TaxonomyWithCountsSchema,
} from '@interview-prep/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn, writeTree } from '../content/testing.ts';
import { fakeAi, useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  const dir = await tempDir();
  await writeBuiltIn(join(dir, 'content'), {
    'questions/peer.md': questionMd({ id: 'peer', title: 'Peer conflict', tracks: ['ic'], follow_ups: ['Why?'] }),
    'questions/graph.md': questionMd({ id: 'graph', category: 'coding', subcategory: 'graphs', title: 'Build order' }),
    'personas/zed.md': markdown({ name: 'Zed the bar raiser', kind: 'interviewer', pushback: 'high', rounds: ['bar raiser'] }, 'Probes.'),
    'personas/ann.md': markdown({ name: 'Ann the manager', kind: 'interviewer' }, 'Asks.'),
    'personas/coach.md': markdown({ name: 'Coach', kind: 'coach' }, 'Coaches.'),
  });
  await writeTree(join(dir, 'library'), {
    'questions/broken.md': questionMd({ category: 'nope' }),
    'collections/loop.yaml': stringify({ name: 'Loop', questions: ['graph'] }),
  });
  const content = await createContentLibrary({ builtInDir: join(dir, 'content'), libraryDir: join(dir, 'library') });
  app = createApp({ env: {}, homeDir: dir, content, ai: await fakeAi() });
});

const get = (path: string) => app.request(path);

describe('GET /api/questions', () => {
  it('lists question summaries in standard order with the total', async () => {
    const res = await get('/api/questions');

    expect(res.status).toBe(200);
    const body = QuestionListSchema.parse(await res.json());
    expect(body.total).toBe(2);
    expect(body.questions.map((q) => q.id)).toEqual(['peer', 'graph']);
    expect(body.questions[0]).not.toHaveProperty('text');
  });

  it('applies filters, search and collections from the query string', async () => {
    const ids = async (query: string) => QuestionListSchema.parse(await (await get(`/api/questions?${query}`)).json()).questions.map((q) => q.id);

    expect(await ids('category=coding')).toEqual(['graph']);
    expect(await ids('track=ic&q=PEER')).toEqual(['peer']);
    expect(await ids('collection=loop')).toEqual(['graph']);
    expect(await ids('category=unknown')).toEqual([]);
  });

  it('rejects a value outside the allowed ones, naming the parameter', async () => {
    const res = await get('/api/questions?track=manager');

    expect(res.status).toBe(400);
    expect(ApiErrorSchema.parse(await res.json()).error).toMatchObject({ code: 'invalid_request', field: 'track' });
  });

  it('rejects a repeated parameter', async () => {
    const res = await get('/api/questions?category=a&category=b');

    expect(res.status).toBe(400);
    expect(ApiErrorSchema.parse(await res.json()).error).toMatchObject({ code: 'invalid_request', field: 'category' });
  });

  it('rejects an unknown collection', async () => {
    const res = await get('/api/questions?collection=nope');

    expect(res.status).toBe(400);
    expect(ApiErrorSchema.parse(await res.json()).error).toMatchObject({ field: 'collection', message: 'No collection with id "nope".' });
  });
});

describe('GET /api/questions/:id', () => {
  it('returns the full question', async () => {
    const res = await get('/api/questions/peer');

    expect(res.status).toBe(200);
    expect(QuestionSchema.parse(await res.json())).toMatchObject({ id: 'peer', followUps: ['Why?'], text: expect.any(String) });
  });

  it('answers 404 not_found for an unknown id', async () => {
    const res = await get('/api/questions/nope');

    expect(res.status).toBe(404);
    expect(ApiErrorSchema.parse(await res.json()).error).toEqual({ code: 'not_found', message: 'No question with id "nope".' });
  });
});

describe('taxonomy, scale and issues', () => {
  it('returns the taxonomy with question counts', async () => {
    const taxonomy = TaxonomyWithCountsSchema.parse(await (await get('/api/taxonomy')).json());

    expect(taxonomy.total).toBe(2);
    expect(taxonomy.categories.map((c) => [c.id, c.questionCount])).toEqual([
      ['behavioral', 1],
      ['coding', 1],
    ]);
  });

  it('returns the level scale', async () => {
    expect(ScaleFileSchema.parse(await (await get('/api/scale')).json()).tracks.ic.levels.map((l) => l.id)).toEqual(['senior', 'staff']);
  });

  it('returns the load issues naming file and field', async () => {
    const body = ContentIssuesSchema.parse(await (await get('/api/content/issues')).json());

    expect(body.issues).toEqual([expect.objectContaining({ field: 'category', origin: 'library', file: expect.stringContaining('broken.md') })]);
  });
});

describe('GET /api/personas', () => {
  it('lists interviewer personas only, sorted by name', async () => {
    const res = await get('/api/personas');

    expect(res.status).toBe(200);
    const body = PersonaListSchema.parse(await res.json());
    expect(body.personas.map((p) => [p.id, p.pushback])).toEqual([['ann', 'medium'], ['zed', 'high']]);
    expect(body.personas.map((p) => p.rounds)).toEqual([undefined, ['bar raiser']]);
  });
});
