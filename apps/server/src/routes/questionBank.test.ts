import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  ApiErrorSchema,
  CollectionListSchema,
  CollectionSummarySchema,
  NEVER_PRACTICED_ID,
  type QuestionDraft,
  QuestionListSchema,
  QuestionSchema,
} from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn, writeTree } from '../content/testing.ts';
import { fakeAi, useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

async function setup(library: Record<string, string> = {}) {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await writeBuiltIn(join(dir, 'content'), {
    'questions/peer.md': questionMd({ id: 'peer', title: 'Peer conflict' }),
    'questions/graph.md': questionMd({ id: 'graph', category: 'coding', subcategory: 'graphs', title: 'Build order' }),
  });
  await writeTree(libraryDir, library);
  const content = await createContentLibrary({ builtInDir: join(dir, 'content'), libraryDir });
  const app = createApp({ env: {}, homeDir: dir, content, ai: await fakeAi() });
  const send = (method: string, path: string, body?: unknown) =>
    app.request(path, body === undefined ? { method } : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { libraryDir, send };
}

const draft: QuestionDraft = { title: 'Missed deadline', text: 'Tell me about a missed deadline.', category: 'behavioral', subcategory: 'failure', tracks: ['em'], levels: [], tags: [], signals: [], followUps: [] };

const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;

describe('POST /api/questions', () => {
  it('creates the question file and answers 201 with the loaded question and its location', async () => {
    const { send, libraryDir } = await setup();

    const res = await send('POST', '/api/questions', draft);

    expect(res.status).toBe(201);
    expect(res.headers.get('location')).toBe('/api/questions/missed-deadline');
    const question = QuestionSchema.parse(await res.json());
    expect(await readFile(join(libraryDir, question.path), 'utf8')).toContain('id: missed-deadline');
  });

  it('answers 400 for a body that is not a question draft', async () => {
    const { send } = await setup();

    const res = await send('POST', '/api/questions', { text: 3 });

    expect(res.status).toBe(400);
    expect((await errorOf(res)).code).toBe('invalid_request');
  });

  it('answers 400 for a body that is not JSON', async () => {
    const { send } = await setup();

    const res = await send('POST', '/api/questions');

    expect(res.status).toBe(400);
  });

  it('answers 422 with field errors when the question is invalid', async () => {
    const { send } = await setup();

    const res = await send('POST', '/api/questions', { ...draft, text: '' });

    expect(res.status).toBe(422);
    const error = await errorOf(res);
    expect(error).toMatchObject({ code: 'validation_failed', fields: [{ field: 'text', message: expect.any(String) }] });
  });
});

describe('PUT /api/questions/:id', () => {
  it('saves an edit and answers with the question', async () => {
    const { send } = await setup();

    const res = await send('PUT', '/api/questions/peer', { ...draft, title: 'Peer conflict, mine' });

    expect(res.status).toBe(200);
    expect(QuestionSchema.parse(await res.json())).toMatchObject({ id: 'peer', title: 'Peer conflict, mine', origin: 'library', source: 'built-in' });
  });

  it('answers 404 for an unknown question and 422 for an invalid draft', async () => {
    const { send } = await setup();

    expect((await send('PUT', '/api/questions/nope', draft)).status).toBe(404);
    expect((await send('PUT', '/api/questions/peer', { ...draft, tracks: [] })).status).toBe(422);
  });
});

describe('DELETE /api/questions/:id', () => {
  it('deletes a library question and refuses a built-in one', async () => {
    const { send } = await setup({ 'questions/mine.md': questionMd({ id: 'mine' }) });

    const res = await send('DELETE', '/api/questions/mine');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: 'mine', restored: null });

    const refused = await send('DELETE', '/api/questions/peer');
    expect(refused.status).toBe(409);
    expect((await errorOf(refused)).code).toBe('read_only');
  });
});

describe('collections', () => {
  it('lists collections, Never practiced last', async () => {
    const { send } = await setup({ 'collections/loop.yaml': stringify({ name: 'Loop', questions: ['graph'] }) });

    const list = CollectionListSchema.parse(await (await send('GET', '/api/collections')).json());

    expect(list.collections.map((c) => [c.id, c.questionCount])).toEqual([['loop', 1], [NEVER_PRACTICED_ID, 2]]);
  });

  it('creates, changes and deletes a hand-made collection', async () => {
    const { send } = await setup();

    const created = await send('POST', '/api/collections', { name: 'Loop' });
    expect(created.status).toBe(201);
    expect(CollectionSummarySchema.parse(await created.json()).id).toBe('loop');

    const changed = await send('PATCH', '/api/collections/loop', { add: ['peer', 'graph'], name: 'Northwind' });
    expect(CollectionSummarySchema.parse(await changed.json())).toMatchObject({ name: 'Northwind', questionCount: 2 });

    expect((await send('DELETE', '/api/collections/loop')).status).toBe(200);
    expect((await send('DELETE', '/api/collections/loop')).status).toBe(404);
  });

  it('answers 422 for an empty name and an empty change', async () => {
    const { send } = await setup({ 'collections/loop.yaml': stringify({ name: 'Loop', questions: [] }) });

    const create = await send('POST', '/api/collections', { name: ' ' });
    expect(create.status).toBe(422);
    expect((await errorOf(create)).fields?.[0]?.field).toBe('name');
    expect((await send('PATCH', '/api/collections/loop', {})).status).toBe(422);
  });

  it('refuses to change Never practiced', async () => {
    const { send } = await setup();

    const res = await send('PATCH', `/api/collections/${encodeURIComponent(NEVER_PRACTICED_ID)}`, { name: 'X' });

    expect(res.status).toBe(409);
  });
});

describe('GET /api/questions?collection=smart:never-practiced', () => {
  it('lists the questions no session names', async () => {
    const { send } = await setup({ 'sessions/s1/session.md': markdown({ questions: ['peer'] }, 'Transcript') });

    const res = await send('GET', `/api/questions?collection=${encodeURIComponent(NEVER_PRACTICED_ID)}`);

    expect(QuestionListSchema.parse(await res.json()).questions.map((q) => q.id)).toEqual(['graph']);
  });

  it('still filters within the smart collection', async () => {
    const { send } = await setup();

    const res = await send('GET', `/api/questions?collection=${encodeURIComponent(NEVER_PRACTICED_ID)}&category=coding`);

    expect(QuestionListSchema.parse(await res.json()).questions.map((q) => q.id)).toEqual(['graph']);
  });
});
