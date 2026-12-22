import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { ApiErrorSchema, DiagramResponseSchema, type SessionView, SessionViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

const SCRIPT: FakeScript = {
  conversation: {
    'interviewer/system': ['Hello. Tell me about a disagreement.'],
    'interviewer/system-design': ['Hi. Design a URL shortener.', { cases: [{ when: 'Components:', reply: '[[FOLLOW_UP]] I see {{line:Components:}}.' }, { when: '', reply: '[[FOLLOW_UP]] Go on.' }] }],
  },
};

async function setupApp() {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'taxonomy.yaml': stringify({ categories: [{ id: 'behavioral', name: 'Behavioral', subcategories: [{ id: 'conflict', name: 'Conflict' }] }, { id: 'system-design', name: 'System design', subcategories: [{ id: 'storage', name: 'Storage' }] }] }),
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement' }),
    'questions/d1.md': questionMd({ id: 'd1', title: 'URL shortener', category: 'system-design', subcategory: 'storage' }),
    'questions/d2.md': questionMd({ id: 'd2', title: 'Rate limiter', category: 'system-design', subcategory: 'storage' }),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes.'),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: SCRIPT });
  let now = Date.UTC(2026, 11, 22, 9, 0);
  const app = createApp({ env: {}, homeDir: dir, content, ai, practice: { now: () => now, random: () => 0 } });
  return { app, ai, advance: (ms: number) => void (now += ms) };
}

type App = Awaited<ReturnType<typeof setupApp>>['app'];
const send = (app: App, method: string, path: string, body?: unknown) => app.request(path, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? '{}' : typeof body === 'string' ? body : JSON.stringify(body) });
const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;
const designSetup = { type: 'system-design', level: 'staff', persona: 'bar-raiser', pushback: 'medium', source: { kind: 'category' }, length: { kind: 'minutes', minutes: 45 }, feedback: 'end' };
const behavioral = { ...designSetup, type: 'behavioral', level: 'senior_em', length: { kind: 'questions', count: 1 } };
const scene = { elements: [{ id: 'c', type: 'rectangle', x: 0, y: 0, width: 160, height: 80, boundElements: [{ id: 't', type: 'text' }] }, { id: 't', type: 'text', x: 5, y: 5, width: 40, height: 20, text: 'Client', containerId: 'c' }] };

async function create(app: App, body: unknown = designSetup): Promise<SessionView> {
  const res = await send(app, 'POST', '/api/sessions', body);
  expect(res.status).toBe(201);
  return SessionViewSchema.parse(await res.json());
}

async function turn(app: App, id: string, answer?: string): Promise<string> {
  return (await send(app, 'POST', `/api/sessions/${id}/turns`, answer === undefined ? {} : { answer })).text();
}

describe('system design sessions through the API', () => {
  it('creates a one-question session with the design state', async () => {
    const { app } = await setupApp();
    const view = await create(app);
    expect(view).toMatchObject({ questionCount: 1, labels: { type: 'System design' }, design: { phase: 'requirements', suggested: null, notes: '' } });
    expect(view.design?.phases).toHaveLength(7);
  });

  it('saves the scene and notes and sends the components to the interviewer with the next answer', async () => {
    const { app } = await setupApp();
    const { id } = await create(app);
    await turn(app, id);
    const res = await send(app, 'PUT', `/api/sessions/${id}/design`, { scene, notes: '- 100M/day' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ diagram: 'Components: Client', savedAt: expect.any(String) });
    expect(await turn(app, id, 'Here is my first box.')).toContain('I see Client.');
  });

  it('refuses a save with neither part, too many elements, or too large a body', async () => {
    const { app } = await setupApp();
    const { id } = await create(app);
    expect((await send(app, 'PUT', `/api/sessions/${id}/design`, {})).status).toBe(400);
    const many = { scene: { elements: Array.from({ length: 5001 }, (_, i) => ({ id: `e${i}`, type: 'rectangle' })) } };
    expect((await send(app, 'PUT', `/api/sessions/${id}/design`, many)).status).toBe(400);
    const huge = JSON.stringify({ notes: 'x'.repeat(3 * 1024 * 1024) });
    const res = await send(app, 'PUT', `/api/sessions/${id}/design`, huge);
    expect(res.status).toBe(413);
    expect((await errorOf(res)).code).toBe('too_large');
  });

  it('refuses saves and phase changes for an ended or a non-design session', async () => {
    const { app } = await setupApp();
    const other = await create(app, behavioral);
    expect((await errorOf(await send(app, 'PUT', `/api/sessions/${other.id}/design`, { notes: 'n' }))).code).toBe('not_design');
    expect((await errorOf(await send(app, 'POST', `/api/sessions/${other.id}/phase`, { phase: 'api' }))).code).toBe('not_design');
    const { id } = await create(app);
    await send(app, 'POST', `/api/sessions/${id}/end`);
    const res = await send(app, 'PUT', `/api/sessions/${id}/design`, { notes: 'late' });
    expect(res.status).toBe(409);
    expect((await errorOf(res)).code).toBe('session_ended');
    expect((await send(app, 'PUT', '/api/sessions/2026-01-01-nope/design', { notes: 'n' })).status).toBe(404);
  });

  it('makes a phase current at the elapsed time and refuses an unknown phase', async () => {
    const { app, advance } = await setupApp();
    const { id } = await create(app);
    advance(4 * 60_000);
    const res = await send(app, 'POST', `/api/sessions/${id}/phase`, { phase: 'estimates' });
    expect(res.status).toBe(200);
    const view = SessionViewSchema.parse(await res.json());
    expect(view.design?.phases.slice(0, 2).map((p) => [p.state, p.usedMs])).toEqual([['done', 240_000], ['current', 0]]);
    expect((await send(app, 'POST', `/api/sessions/${id}/phase`, { phase: 'lunch' })).status).toBe(400);
  });

  it('returns the saved scene, none before drawing, and the problem with a bad file', async () => {
    const { app } = await setupApp();
    const view = await create(app);
    const read = async () => DiagramResponseSchema.parse(await (await app.request(`/api/sessions/${view.id}/diagram`)).json());
    expect(await read()).toEqual({ scene: null, issue: null });
    await send(app, 'PUT', `/api/sessions/${view.id}/design`, { scene });
    expect((await read()).scene?.elements.map((e) => e.id)).toEqual(['c', 't']);
    await writeFile(join(dirname(view.file), 'diagram.excalidraw'), 'nope');
    expect((await read()).issue).toMatch(/^diagram\.excalidraw/);
    expect((await app.request('/api/sessions/2026-01-01-nope/diagram')).status).toBe(404);
  });

  it('reads a design session back from its file with phases, diagram text and notes', async () => {
    const { app } = await setupApp();
    const view = await create(app);
    await send(app, 'PUT', `/api/sessions/${view.id}/design`, { scene, notes: 'n1' });
    await send(app, 'POST', `/api/sessions/${view.id}/end`);
    expect(await readFile(join(dirname(view.file), 'notes.md'), 'utf8')).toBe('n1');
    const restarted = await setupAppSharing(view.file);
    expect(restarted).toMatchObject({ design: { diagram: 'Components: Client', notes: 'n1', suggested: null } });
  });
});

/** A fresh app over the same library reads the session from its file (no live session). */
async function setupAppSharing(file: string): Promise<SessionView> {
  const libraryDir = dirname(dirname(dirname(file)));
  const content = await createContentLibrary({ builtInDir: join(dirname(libraryDir), 'content'), libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dirname(libraryDir), 'ai.yaml'), fakeScript: SCRIPT });
  const app = createApp({ env: {}, homeDir: dirname(libraryDir), content, ai });
  return SessionViewSchema.parse(await (await app.request(`/api/sessions/${file.split('/').at(-2)}`)).json());
}
