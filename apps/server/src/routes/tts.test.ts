import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, TtsViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { createFakeTts, createTtsRuntime } from '../tts/index.ts';
import { emptyContent, fakeAi, useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

async function setup(provider = createFakeTts({ voices: ['en_US-lessac-medium'] })) {
  const dir = await tempDir();
  const personalFile = join(dir, 'tts.yaml');
  const tts = await createTtsRuntime({ env: {}, homeDir: dir, personalFile, cacheDir: join(dir, 'cache'), provider });
  const app = createApp({ env: {}, homeDir: dir, content: await emptyContent(), ai: await fakeAi(), tts });
  return { app, personalFile, tts };
}

const json = (method: string, body: unknown) => ({ method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;

describe('voice settings routes (025)', () => {
  it('PUT with a voice that is not installed starts its download for that role; a different voice meanwhile is refused', async () => {
    const fake = createFakeTts({ voices: ['en_US-lessac-medium'] });
    let finish: () => void = () => undefined;
    const { app, tts } = await setup({ ...fake, download: async (voice, onProgress) => { await new Promise<void>((r) => (finish = r)); await fake.download(voice, onProgress); } });
    const res = await app.request('/api/settings/tts', json('PUT', { interviewerVoice: 'en_US-ryan-medium' }));
    expect(res.status).toBe(200);
    expect(TtsViewSchema.parse(await res.json()).status.download).toMatchObject({ voice: 'en_US-ryan-medium', roles: ['interviewer'] });
    const second = await app.request('/api/settings/tts', json('PUT', { coachVoice: 'en_US-amy-medium' }));
    expect(second.status).toBe(409);
    expect(await errorOf(second)).toMatchObject({ code: 'download_running', message: 'Another voice is downloading. Wait for it to finish.' });
    finish();
    await tts.idle();
  });

  it('POST restore-defaults resets the voice settings; an invalid file answers 409', async () => {
    const { app, personalFile } = await setup();
    await app.request('/api/settings/tts', json('PUT', { speed: 1.2 }));
    const res = await app.request('/api/settings/tts/restore-defaults', { method: 'POST' });
    expect(res.status).toBe(200);
    expect(TtsViewSchema.parse(await res.json()).settings.speed).toBe(1);
    await writeFile(personalFile, 'speed: [\n');
    const broken = await app.request('/api/settings/tts/restore-defaults', { method: 'POST' });
    expect(broken.status).toBe(409);
    expect((await errorOf(broken)).code).toBe('config_invalid');
  });
});

describe('voice settings routes', () => {
  it('GET returns the view', async () => {
    const { app, personalFile } = await setup();
    const view = TtsViewSchema.parse(await (await app.request('/api/settings/tts')).json());
    expect(view).toMatchObject({ testMode: true, personalFile, status: { available: true } });
  });

  it('PUT saves a patch to the personal file; a bad value is refused', async () => {
    const { app, personalFile } = await setup();
    const res = await app.request('/api/settings/tts', json('PUT', { speed: 1.1 }));
    expect(TtsViewSchema.parse(await res.json()).settings.speed).toBe(1.1);
    expect(await readFile(personalFile, 'utf8')).toContain('speed: 1.1');
    expect((await app.request('/api/settings/tts', json('PUT', { speed: 3 }))).status).toBe(400);
  });

  it('download accepts only an offered voice and answers the view', async () => {
    const { app, tts } = await setup(createFakeTts({ voices: [] }));
    expect((await app.request('/api/settings/tts/download', json('POST', { voice: 'de_DE-thorsten-medium' }))).status).toBe(400);
    expect((await app.request('/api/settings/tts/download', json('POST', { voice: 'en_US-amy-medium' }))).status).toBe(200);
    await tts.idle();
    expect(TtsViewSchema.parse(await (await app.request('/api/settings/tts')).json()).voices.map((v) => v.id)).toEqual(['en_US-amy-medium']);
  });

  it('restart answers the view', async () => {
    const { app } = await setup();
    TtsViewSchema.parse(await (await app.request('/api/settings/tts/restart', { method: 'POST' })).json());
  });
});

describe('POST /api/tts/speak', () => {
  it('answers WAV audio for a role', async () => {
    const { app } = await setup();
    const res = await app.request('/api/tts/speak', json('POST', { text: 'Tell me about a time.', role: 'interviewer' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('audio/wav');
    expect(new TextDecoder().decode((await res.arrayBuffer()).slice(0, 4))).toBe('RIFF');
  });

  it('refuses a bad body or text with nothing to say as invalid_request', async () => {
    const { app } = await setup();
    expect((await errorOf(await app.request('/api/tts/speak', json('POST', { text: 'Hi', role: 'grader' })))).code).toBe('invalid_request');
    const res = await app.request('/api/tts/speak', json('POST', { text: '** []', role: 'coach' }));
    expect([res.status, (await errorOf(res)).code]).toEqual([400, 'invalid_request']);
  });

  it('answers 503 tts_failed with the plain message when no voice is there', async () => {
    const { app } = await setup(createFakeTts({ voices: [] }));
    const res = await app.request('/api/tts/speak', json('POST', { text: 'Hi.', role: 'interviewer' }));
    expect(res.status).toBe(503);
    expect(await errorOf(res)).toMatchObject({ code: 'tts_failed', message: expect.stringContaining('No English voice') });
  });

  it('answers 503 for every voice route when voices are not configured', async () => {
    const dir = await tempDir();
    const app = createApp({ env: {}, homeDir: dir, content: await emptyContent(), ai: await fakeAi() });
    expect((await app.request('/api/settings/tts')).status).toBe(503);
    expect((await app.request('/api/tts/speak', json('POST', { text: 'Hi.', role: 'coach' }))).status).toBe(503);
  });
});
