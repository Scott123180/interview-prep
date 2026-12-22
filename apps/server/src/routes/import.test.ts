import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, type ConfirmItem, ImportResultSchema, PastePreviewSchema, PasteInfoSchema, PreviewResponseSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { questionMd, writeBuiltIn } from '../content/testing.ts';
import { fakeAi, useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

async function setup(withLibrary = true) {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await writeBuiltIn(join(dir, 'content'), { 'questions/peer.md': questionMd({ id: 'peer', title: 'Peer conflict' }, 'Tell me about a conflict with a peer.') });
  const content = await createContentLibrary({ builtInDir: join(dir, 'content'), ...(withLibrary ? { libraryDir } : {}) });
  const app = createApp({ env: {}, homeDir: dir, content, ai: await fakeAi() });
  const post = (path: string, body: unknown) => app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { libraryDir, post };
}

const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;
const item = (text: string, extra: Partial<ConfirmItem['draft']> = {}): ConfirmItem => ({
  draft: { text, category: 'behavioral', subcategory: 'conflict', tracks: ['em', 'ic'], levels: [], tags: [], signals: [], followUps: [], ...extra },
});

describe('POST /api/import/preview', () => {
  it('answers with one row per question and writes nothing', async () => {
    const { post, libraryDir } = await setup();

    const res = await post('/api/import/preview', { files: [{ path: 'a.csv', size: 40, text: 'text,category\nA new one,behavioral\nTell me about a conflict with a peer,behavioral\n' }] });

    expect(res.status).toBe(200);
    const preview = PreviewResponseSchema.parse(await res.json());
    expect(preview.rows.map((r) => r.status)).toEqual(['new', 'duplicate']);
    expect(existsSync(libraryDir)).toBe(false);
  });

  it('answers 400 for a body that is not a preview request', async () => {
    const { post } = await setup();

    expect((await post('/api/import/preview', { files: [] })).status).toBe(400);
    expect((await post('/api/import/preview', 'not json')).status).toBe(400);
  });

  it('answers 413 for more than 200 files', async () => {
    const { post } = await setup();
    const files = Array.from({ length: 201 }, (_, i) => ({ path: `${i}.md`, size: 1, text: 'x' }));

    const res = await post('/api/import/preview', { files });

    expect(res.status).toBe(413);
    expect((await errorOf(res)).code).toBe('too_large');
  });

  it('answers 413 for a body over 6 MB before reading it', async () => {
    const { post } = await setup();

    const res = await post('/api/import/preview', { files: [{ path: 'a.md', size: 1, text: 'x'.repeat(6_500_000) }] });

    expect(res.status).toBe(413);
    expect((await errorOf(res)).code).toBe('too_large');
  });
});

describe('POST /api/import', () => {
  it('writes the questions and the collection and answers 201', async () => {
    const { post, libraryDir } = await setup();

    const res = await post('/api/import', { source: 'a.csv', items: [item('A new one')] });

    expect(res.status).toBe(201);
    const result = ImportResultSchema.parse(await res.json());
    expect(result.questions[0]?.path).toBe('questions/behavioral/conflict/a-new-one.md');
    expect(await readFile(join(libraryDir, result.questions[0]!.path), 'utf8')).toContain('source: imported');
    expect(existsSync(join(libraryDir, result.collection.path!))).toBe(true);
  });

  it('answers 422 naming the item and field, and writes nothing', async () => {
    const { post, libraryDir } = await setup();

    const res = await post('/api/import', { source: 'a.csv', items: [item('Fine'), item('Bad', { levels: ['wizard'] })] });

    expect(res.status).toBe(422);
    expect((await errorOf(res)).fields).toEqual([{ field: 'items.1.levels', message: expect.any(String) }]);
    expect(existsSync(libraryDir)).toBe(false);
  });

  it('answers 409 without a library folder', async () => {
    const { post } = await setup(false);

    const res = await post('/api/import', { source: 'a.csv', items: [item('Fine')] });

    expect(res.status).toBe(409);
    expect((await errorOf(res)).code).toBe('no_library');
  });

  it('answers 413 for more than 1,000 items', async () => {
    const { post } = await setup();

    const res = await post('/api/import', { source: 'a.csv', items: Array.from({ length: 1001 }, (_, i) => item(`Q ${i}`)) });

    expect(res.status).toBe(413);
  });
});

describe('POST /api/import/paste', () => {
  const TEXT = 'They asked: Tell me about a time you disagreed with your manager.';
  async function pasteApp(answer: unknown) {
    const dir = await tempDir();
    await writeBuiltIn(join(dir, 'content'), { 'questions/peer.md': questionMd({ id: 'peer', title: 'Peer conflict' }, 'Tell me about a conflict with a peer.') });
    const content = await createContentLibrary({ builtInDir: join(dir, 'content'), libraryDir: join(dir, 'library') });
    const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { complete: { 'extraction/questions-system': answer } } });
    const app = createApp({ env: {}, homeDir: dir, content, ai });
    const post = (body: unknown) => app.request('/api/import/paste', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return Object.assign(post, { info: () => app.request('/api/import/paste') });
  }
  const found = { text: 'Tell me about a time you disagreed with your manager.', quote: 'Tell me about a time you disagreed with your manager', category: null, subcategory: null, tags: [] };

  it('answers the review rows of the questions found, under the pasted-text label', async () => {
    const post = await pasteApp({ questions: [found, { ...found, text: 'Made up?', quote: 'nowhere in it' }] });
    const res = await post({ text: TEXT });
    expect(res.status).toBe(200);
    const body = PastePreviewSchema.parse(await res.json());
    expect(body.preview.rows.map((r) => [r.file, r.location, r.draft?.text])).toEqual([['pasted text', 'question 1', found.text]]);
    expect(body).toMatchObject({ dropped: 1, ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' } });
  });

  it('names where the text would go without sending anything', async () => {
    const post = await pasteApp({ questions: [] });
    const res = await post.info();
    expect(PasteInfoSchema.parse(await res.json())).toEqual({ extraction: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' } });
  });

  it('answers 422 for empty text and 502 with a plain message when the AI fails', async () => {
    const post = await pasteApp({ fail: 'not_signed_in' });
    expect((await post({ text: '   ' })).status).toBe(422);
    const res = await post({ text: TEXT });
    expect(res.status).toBe(502);
    expect(await errorOf(res)).toMatchObject({ code: 'ai_failed', message: expect.stringMatching(/sign/i) });
  });
});
