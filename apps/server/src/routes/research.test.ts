import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, ResearchEventSchema, ResearchQuestionsResultSchema, ResearchViewSchema, RoleDetailSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { BUILT_IN_CONTENT_DIR, createContentLibrary } from '../content/index.ts';
import { answerFixture } from '../research/testing.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

async function setup() {
  const dir = await tempDir();
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: { complete: { 'research/system': await answerFixture('answer-ok') } } });
  const app = await createApp({ env: {}, homeDir: dir, content, ai });
  const created = await app.request('/api/roles', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ company: 'Northwind Robotics', title: 'Senior EM', track: 'em' }) });
  const slug = RoleDetailSchema.parse(await created.json()).role.slug;
  return { app, slug };
}

type App = Awaited<ReturnType<typeof setup>>['app'];
const send = (app: App, method: string, path: string, body: unknown = {}) => app.request(path, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;
const research = async (app: App, slug: string) => (await send(app, 'POST', `/api/roles/${slug}/research`)).text();

describe('research routes', () => {
  it('GET shows the research view, and 404 for an unknown role', async () => {
    const { app, slug } = await setup();
    const res = await app.request(`/api/roles/${slug}/research`);
    expect(ResearchViewSchema.parse(await res.json())).toMatchObject({ state: 'none' });
    const missing = await app.request('/api/roles/nope/research');
    expect([missing.status, (await errorOf(missing)).code]).toEqual([404, 'not_found']);
  });

  it('POST streams started then done as NDJSON', async () => {
    const { app, slug } = await setup();
    const res = await send(app, 'POST', `/api/roles/${slug}/research`);
    expect(res.headers.get('content-type')).toContain('application/x-ndjson');
    const events = (await res.text()).trim().split('\n').map((l) => ResearchEventSchema.parse(JSON.parse(l)));
    expect(events.map((e) => e.type)).toEqual(['started', 'done']);
  });

  it('PUT moves a suggestion, refusing an unknown kind or action and a move that is not allowed', async () => {
    const { app, slug } = await setup();
    await research(app, slug);
    const ok = await send(app, 'PUT', `/api/roles/${slug}/research/suggestions/values`, { action: 'accept' });
    expect(ResearchViewSchema.parse(await ok.json()).values).toHaveLength(2);
    expect((await send(app, 'PUT', `/api/roles/${slug}/research/suggestions/gossip`, { action: 'accept' })).status).toBe(400);
    expect((await send(app, 'PUT', `/api/roles/${slug}/research/suggestions/values`, { action: 'apply' })).status).toBe(400);
    const again = await send(app, 'PUT', `/api/roles/${slug}/research/suggestions/values`, { action: 'accept' });
    expect([again.status, (await errorOf(again)).code]).toEqual([409, 'not_pending']);
  });

  it('GET questions previews the review; POST questions writes them and answers 201', async () => {
    const { app, slug } = await setup();
    await research(app, slug);
    const preview = (await (await app.request(`/api/roles/${slug}/research/questions`)).json()) as { source: string; preview: { rows: { draft: { text: string; category?: string } }[] } };
    expect(preview.source).toBe('Northwind Robotics research');
    const draft = { ...preview.preview.rows[0]!.draft, category: 'behavioral', subcategory: 'conflict' };
    const res = await send(app, 'POST', `/api/roles/${slug}/research/questions`, { items: [{ draft }] });
    expect(res.status).toBe(201);
    expect(ResearchQuestionsResultSchema.parse(await res.json()).collection.name).toBe('Reported: Northwind Robotics');
    const empty = await send(app, 'POST', `/api/roles/${slug}/research/questions`, { items: [] });
    expect(empty.status).toBe(400);
  });
});
