import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, DEFAULT_STT_SETTINGS, MAX_RECORDING_BYTES, SttViewSchema, TranscriptSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { createSttRuntime, type FakeSttScript } from '../stt/index.ts';
import { emptyContent, fakeAi, useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

async function setup(fakeScript?: FakeSttScript) {
  const dir = await tempDir();
  const personalFile = join(dir, 'stt.yaml');
  const stt = await createSttRuntime({ env: { STT_PROVIDER: 'fake' }, homeDir: dir, personalFile, ...(fakeScript ? { fakeScript } : {}) });
  const app = createApp({ env: {}, homeDir: dir, content: await emptyContent(), ai: await fakeAi(), stt });
  return { app, personalFile };
}

const json = (method: string, body: unknown) => ({ method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const audio = (bytes: Uint8Array) => ({ method: 'POST', headers: { 'content-type': 'audio/webm' }, body: bytes });
const errorOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error;

describe('speech settings routes', () => {
  it('POST restore-defaults resets model, device and start at launch, keeps keep-audio; an invalid file answers 409 (025)', async () => {
    const { app, personalFile } = await setup();
    await app.request('/api/settings/stt', json('PUT', { model: 'base', keepAudio: true }));
    const res = await app.request('/api/settings/stt/restore-defaults', { method: 'POST' });
    expect(res.status).toBe(200);
    expect(SttViewSchema.parse(await res.json()).settings).toEqual({ ...DEFAULT_STT_SETTINGS, keepAudio: true });
    await writeFile(personalFile, 'model: [\n');
    const broken = await app.request('/api/settings/stt/restore-defaults', { method: 'POST' });
    expect(broken.status).toBe(409);
    expect((await errorOf(broken)).code).toBe('config_invalid');
  });

  it('GET returns the view', async () => {
    const { app, personalFile } = await setup();
    const view = SttViewSchema.parse(await (await app.request('/api/settings/stt')).json());
    expect(view).toMatchObject({ testMode: true, personalFile, settings: DEFAULT_STT_SETTINGS });
  });

  it('PUT saves the settings to the personal file', async () => {
    const { app, personalFile } = await setup();
    const res = await app.request('/api/settings/stt', json('PUT', { ...DEFAULT_STT_SETTINGS, model: 'base', keepAudio: true }));
    expect(res.status).toBe(200);
    expect(SttViewSchema.parse(await res.json()).settings).toMatchObject({ model: 'base', keepAudio: true });
    expect(await readFile(personalFile, 'utf8')).toContain('keep_audio: true');
  });

  it('PUT with a patch changes only the given keys', async () => {
    const { app, personalFile } = await setup();
    await app.request('/api/settings/stt', json('PUT', { model: 'base' }));
    const res = await app.request('/api/settings/stt', json('PUT', { keepAudio: true }));
    expect(SttViewSchema.parse(await res.json()).settings).toMatchObject({ model: 'base', keepAudio: true });
    expect(await readFile(personalFile, 'utf8')).not.toContain('device');
  });

  it('PUT refuses a body that does not parse', async () => {
    const { app } = await setup();
    const res = await app.request('/api/settings/stt', json('PUT', { model: 'huge' }));
    expect(res.status).toBe(400);
    expect((await errorOf(res)).code).toBe('invalid_request');
  });

  it('restart and download answer the view', async () => {
    const { app } = await setup();
    for (const path of ['/api/settings/stt/restart', '/api/settings/stt/download']) {
      const res = await app.request(path, { method: 'POST' });
      expect(res.status).toBe(200);
      SttViewSchema.parse(await res.json());
    }
  });
});

describe('POST /api/stt/transcribe', () => {
  it('transcribes the raw body', async () => {
    const { app } = await setup({ transcripts: [{ text: 'testing one two' }] });
    const res = await app.request('/api/stt/transcribe', audio(new Uint8Array([1, 2, 3])));
    expect(res.status).toBe(200);
    expect(TranscriptSchema.parse(await res.json()).text).toBe('testing one two');
  });

  it('refuses an empty body and a body over the limit', async () => {
    const { app } = await setup();
    expect((await app.request('/api/stt/transcribe', audio(new Uint8Array(0)))).status).toBe(400);
    const big = await app.request('/api/stt/transcribe', audio(new Uint8Array(MAX_RECORDING_BYTES + 1)));
    expect(big.status).toBe(413);
    expect((await errorOf(big)).code).toBe('too_large');
  });

  it('answers a speech failure with 503 stt_failed and its message', async () => {
    const { app } = await setup({ transcripts: [{ fail: 'crashed' }] });
    const res = await app.request('/api/stt/transcribe', audio(new Uint8Array([1])));
    expect(res.status).toBe(503);
    expect(await errorOf(res)).toMatchObject({ code: 'stt_failed', message: 'Scripted crashed' });
  });

  it('says speech to text is unavailable when the app has none', async () => {
    const app = createApp({ env: {}, homeDir: '/', content: await emptyContent(), ai: await fakeAi() });
    const res = await app.request('/api/settings/stt');
    expect(res.status).toBe(503);
    expect((await errorOf(res)).code).toBe('stt_failed');
  });
});
