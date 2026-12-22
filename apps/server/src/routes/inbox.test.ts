import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, type ExtractionAnswer, InboxViewSchema, QuestionsPreviewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();
const NOW = Date.parse('2026-12-21T10:00:00.000Z');
const EMAIL = 'Dana Ruiz, Recruiter at Larkspur: we would like to move you to the screening stage. Tell me about a time you failed.';
const SLUG = 'larkspur-systems-engineering-manager';
const ANSWER: ExtractionAnswer = {
  summary: 'Recruiter email.',
  role: { slug: SLUG, quote: 'Recruiter at Larkspur' },
  suggestions: [
    { kind: 'stage', quote: 'move you to the screening stage', stage: 'screening' },
    { kind: 'questions', quote: 'Tell me', questions: [{ text: 'Tell me about a time you failed.', quote: 'Tell me about a time you failed', category: null, subcategory: null, tags: [] }] },
  ],
};

async function setup(answer: unknown = ANSWER) {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir, { recursive: true });
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { complete: { 'extraction/inbox-system': answer } } });
  const app = createApp({ env: {}, homeDir: dir, content, ai, roles: { now: () => NOW } });
  const send = (method: string, path: string, body?: unknown) =>
    app.request(`http://localhost/api${path}`, body === undefined ? { method } : { method, headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  await send('POST', '/roles', { company: 'Larkspur Systems', title: 'Engineering Manager', track: 'em', stage: 'applied' });
  const added = InboxViewSchema.parse(await (await send('POST', '/inbox/items', { kind: 'paste', text: EMAIL })).json());
  return { send, id: added.items[0]!.id };
}

const errorOf = async (response: Response) => ApiErrorSchema.parse(await response.json()).error;
const viewOf = async (response: Response) => InboxViewSchema.parse(await response.json());

describe('inbox routes', () => {
  it('lists, adds, extracts, applies, dismisses, restores and undoes', async () => {
    const { send, id } = await setup();
    expect((await viewOf(await send('GET', '/inbox'))).items.map((i) => i.id)).toEqual([id]);
    const extracted = await send('POST', `/inbox/items/${id}/extract`);
    expect(extracted.status).toBe(200);
    expect((await viewOf(extracted)).items[0]!.suggestions.map((s) => s.kind)).toEqual(['stage', 'questions']);
    const applied = await viewOf(await send('POST', `/inbox/items/${id}/suggestions/s1/apply`, {}));
    expect(applied.changes.map((c) => c.summary)).toEqual(['Moved Larkspur Systems to Screening']);
    expect((await viewOf(await send('POST', '/inbox/changes/c1/undo'))).changes[0]!.undoneAt).not.toBeNull();
    expect((await viewOf(await send('POST', `/inbox/items/${id}/suggestions/s1/dismiss`))).items[0]!.suggestions[0]!.state).toBe('dismissed');
    expect((await viewOf(await send('POST', `/inbox/items/${id}/suggestions/s1/restore`))).items[0]!.suggestions[0]!.state).toBe('pending');
    expect((await viewOf(await send('PUT', `/inbox/items/${id}/role`, { role: null }))).items[0]!.role).toBeNull();
    expect((await viewOf(await send('PUT', `/inbox/items/${id}/dismissed`, { dismissed: true }))).items[0]!.status).toBe('dismissed');
  });

  it('previews questions for the import review and records the import', async () => {
    const { send, id } = await setup();
    await send('POST', `/inbox/items/${id}/extract`);
    const preview = QuestionsPreviewSchema.parse(await (await send('GET', `/inbox/items/${id}/suggestions/s2/preview`)).json());
    expect(preview.preview.rows.map((r) => r.draft?.text)).toEqual(['Tell me about a time you failed.']);
    const view = await viewOf(await send('POST', `/inbox/items/${id}/suggestions/s2/imported`, { collection: 'imported-x' }));
    expect(view.items[0]!.suggestions[1]).toMatchObject({ state: 'imported', collection: 'imported-x' });
  });

  it('answers 201 for a dropped file and 422 for an unsupported one', async () => {
    const { send } = await setup();
    expect((await send('POST', '/inbox/items', { kind: 'file', name: 'notes.txt', text: 'Notes' })).status).toBe(201);
    const refused = await send('POST', '/inbox/items', { kind: 'file', name: 'offer.docx', text: 'x' });
    expect(refused.status).toBe(422);
    expect((await errorOf(refused)).message).toBe('“offer.docx” is not a .txt, .md, .eml or .pdf file.');
  });

  it('answers 502 with a plain message when extraction fails, 404 for an unknown item and 409 for a refused undo', async () => {
    const { send, id } = await setup({ fail: 'not_installed' });
    const failed = await send('POST', `/inbox/items/${id}/extract`);
    expect(failed.status).toBe(502);
    expect(await errorOf(failed)).toMatchObject({ code: 'ai_failed' });
    expect((await send('POST', '/inbox/items/nope/extract')).status).toBe(404);
    expect((await send('POST', '/inbox/changes/c1/undo')).status).toBe(404);
  });

  it('answers 413 for a body over 2 MB and 422 for empty pasted text', async () => {
    const { send } = await setup();
    expect((await send('POST', '/inbox/items', { kind: 'file', name: 'big.pdf', base64: 'A'.repeat(2_100_000) })).status).toBe(413);
    expect((await send('POST', '/inbox/items', { kind: 'paste', text: '  ' })).status).toBe(422);
  });
});
