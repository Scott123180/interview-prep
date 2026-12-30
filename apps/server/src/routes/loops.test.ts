import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, HistoryListSchema, LoopViewSchema, SessionViewSchema } from '@interview-prep/shared';
import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, writeBuiltIn } from '../content/testing.ts';
import { useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

async function setupApp() {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement' }),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes.'),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml') });
  return createApp({ env: {}, homeDir: dir, content, ai, practice: { now: () => Date.UTC(2026, 11, 30, 9, 0), random: () => 0 } });
}

type App = Awaited<ReturnType<typeof setupApp>>;
const send = (app: App, method: string, path: string, body?: unknown) =>
  app.request(`/api${path}`, { method, headers: { 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
const StartedSchema = z.object({ loop: LoopViewSchema, session: SessionViewSchema });
const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;

const ROUND = { name: 'Values', type: 'behavioral', persona: 'bar-raiser' };
const request = { level: 'senior_em', length: { kind: 'minutes', minutes: 45 }, rounds: [ROUND, { ...ROUND, name: 'Leadership' }] };

describe('loop routes', () => {
  it('starts a loop, reads it back, and starts the next round once round 1 ended', async () => {
    const app = await setupApp();
    const created = await send(app, 'POST', '/loops', request);
    expect(created.status).toBe(201);
    const { loop, session } = StartedSchema.parse(await created.json());
    expect(session.setup.loop).toEqual({ id: loop.id, round: 1, of: 2 });
    expect(LoopViewSchema.parse(await (await send(app, 'GET', `/loops/${loop.id}`)).json())).toMatchObject({ running: 1, next: 2 });
    expect(await errorOf(await send(app, 'POST', `/loops/${loop.id}/next`))).toMatchObject({ code: 'round_running' });
    await send(app, 'POST', `/sessions/${session.id}/end`);
    const next = await send(app, 'POST', `/loops/${loop.id}/next`);
    expect(next.status).toBe(201);
    expect(StartedSchema.parse(await next.json()).session.setup.loop).toEqual({ id: loop.id, round: 2, of: 2 });
  });

  it('lists loop rounds in History with their loop link', async () => {
    const app = await setupApp();
    const { loop } = StartedSchema.parse(await (await send(app, 'POST', '/loops', request)).json());
    const list = HistoryListSchema.parse(await (await send(app, 'GET', '/history')).json());
    expect(list.sessions[0]!.loop).toEqual({ id: loop.id, round: 1, of: 2 });
  });

  it('refuses a malformed body, a failing round and an unknown loop', async () => {
    const app = await setupApp();
    const malformed = await send(app, 'POST', '/loops', { ...request, rounds: [] });
    expect(malformed.status).toBe(400);
    const failing = await send(app, 'POST', '/loops', { ...request, rounds: [ROUND, { name: 'Code', type: 'coding', persona: 'bar-raiser' }] });
    expect(failing.status).toBe(422);
    expect(await errorOf(failing)).toMatchObject({ message: expect.stringMatching(/^Round 2 \(Code\):/), fields: [{ field: 'rounds' }] });
    expect((await send(app, 'GET', '/loops/nope-loop')).status).toBe(404);
  });
});
