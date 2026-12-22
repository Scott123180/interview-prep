import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { createFakeTts, type FakeTtsScript } from './fake.ts';
import type { TtsProvider } from './provider.ts';
import { createTtsRuntime } from './runtime.ts';

const tempDir = useTempDir();

async function setup(script: FakeTtsScript = { voices: ['en_US-lessac-medium', 'en_US-amy-medium'] }, provider?: TtsProvider) {
  const dir = await tempDir();
  const fake = createFakeTts(script);
  const tts = await createTtsRuntime({ env: {}, homeDir: dir, personalFile: join(dir, 'tts.yaml'), cacheDir: join(dir, 'cache'), provider: provider ?? fake });
  return { tts, fake, dir };
}

describe('voice runtime: provider choice', () => {
  it('uses the fake provider with TTS_PROVIDER=fake (test mode)', async () => {
    const dir = await tempDir();
    const tts = await createTtsRuntime({ env: { TTS_PROVIDER: 'fake' }, homeDir: dir, personalFile: join(dir, 'tts.yaml'), cacheDir: join(dir, 'c') });
    expect(tts.testMode).toBe(true);
    expect((await tts.view()).status.state).toBe('ready');
  });

  it('uses the local sidecar otherwise, which reports not installed without starting anything', async () => {
    const dir = await tempDir();
    const tts = await createTtsRuntime({ env: { PATH: '' }, homeDir: dir, personalFile: join(dir, 'tts.yaml'), cacheDir: join(dir, 'c'), sidecarDir: join(dir, 'no-sidecar') });
    const view = await tts.view();
    expect(tts.testMode).toBe(false);
    expect(view.status).toMatchObject({ state: 'not_installed', available: false, command: expect.stringContaining('uv sync --project') });
  });
});

describe('voice runtime: view', () => {
  it('lists voices, offered voices with installed flags and the voice of each role', async () => {
    const { tts } = await setup();
    const view = await tts.view();
    expect(view.voices.map((v) => v.id)).toEqual(['en_US-amy-medium', 'en_US-lessac-medium']);
    expect(view.offered.map((o) => [o.id, o.installed])).toEqual([['en_US-lessac-medium', true], ['en_US-ryan-medium', false], ['en_US-amy-medium', true]]);
    expect(view.status).toMatchObject({ state: 'ready', available: true, roles: { interviewer: { voice: 'en_US-lessac-medium' }, coach: { voice: 'en_US-amy-medium' } } });
  });

  it('says no English voice is installed when only other languages are there', async () => {
    const { tts } = await setup({ voices: ['de_DE-thorsten-medium'] });
    expect((await tts.view()).status).toMatchObject({ state: 'no_voice', available: false, message: expect.stringContaining('No English voice') });
  });

  it('is unavailable when the interviewer voice picked by hand is gone', async () => {
    const { tts } = await setup();
    await tts.save({ interviewerVoice: 'en_US-ryan-medium' });
    expect((await tts.view()).status).toMatchObject({ state: 'ready', available: false, roles: { interviewer: { voice: null, problem: expect.stringContaining('en_US-ryan-medium') } } });
  });
});

describe('voice runtime: save', () => {
  it('saves a patch and stops the engine when the voices folder changes', async () => {
    let stops = 0;
    const fake = createFakeTts({ voices: ['en_US-lessac-medium'] });
    const { tts } = await setup(undefined, { ...fake, stop: async () => void (stops += 1) });
    await tts.save({ speed: 1.2 });
    expect(stops).toBe(0);
    const view = await tts.save({ voicesDir: '/srv/voices' });
    expect(view.settings).toMatchObject({ speed: 1.2, voicesDir: '/srv/voices' });
    expect(stops).toBe(1);
  });
});

describe('voice runtime: speak', () => {
  it('speaks with the role voice and the speed, cleaning the text, and caches the audio', async () => {
    const synthesized: unknown[] = [];
    const fake = createFakeTts({ voices: ['en_US-lessac-medium', 'en_US-amy-medium'] });
    const { tts, dir } = await setup(undefined, { ...fake, synthesize: async (r) => (synthesized.push(r), fake.synthesize(r)) });
    await tts.save({ speed: 0.8 });
    const first = await tts.speak({ text: '**Tell** me [more].', role: 'coach' });
    const second = await tts.speak({ text: '**Tell** me [more].', role: 'coach' });
    expect(second).toEqual(first);
    expect(synthesized).toEqual([{ text: 'Tell me more.', voice: 'en_US-amy-medium', speed: 0.8 }]);
    expect(await readdir(join(dir, 'cache'))).toHaveLength(1);
  });

  it('refuses text that has nothing to say', async () => {
    const { tts } = await setup();
    await expect(tts.speak({ text: '** []', role: 'interviewer' })).rejects.toMatchObject({ kind: 'bad_text' });
  });

  it('fails plainly when the role has no voice', async () => {
    const none = await setup({ voices: [] });
    await expect(none.tts.speak({ text: 'Hi.', role: 'interviewer' })).rejects.toMatchObject({ kind: 'no_voice' });
    const gone = await setup();
    await gone.tts.save({ coachVoice: 'en_US-ryan-medium' });
    await expect(gone.tts.speak({ text: 'Hi.', role: 'coach' })).rejects.toMatchObject({ kind: 'voice_missing', message: expect.stringContaining('en_US-ryan-medium') });
  });
});

describe('voice runtime: download', () => {
  it('downloads in the background and lists the voice when done', async () => {
    let finish: () => void = () => undefined;
    const fake = createFakeTts({ voices: [] });
    const gated: TtsProvider = { ...fake, download: async (voice, onProgress) => {
      onProgress(5 * 1024 * 1024, 63 * 1024 * 1024);
      await new Promise<void>((r) => (finish = r));
      await fake.download(voice, onProgress);
    } };
    const { tts } = await setup(undefined, gated);
    const during = await tts.download('en_US-lessac-medium');
    expect(during.status).toMatchObject({ state: 'downloading', download: { voice: 'en_US-lessac-medium', receivedMb: 5, totalMb: 63 } });
    finish();
    await tts.idle();
    expect((await tts.view()).status).toMatchObject({ state: 'ready', available: true });
  });

  it('reports a failed download in the status and allows another try', async () => {
    const fake = createFakeTts({ voices: [] });
    const { tts } = await setup(undefined, { ...fake, download: async () => Promise.reject(new Error('The voice server answered 503.')) });
    await tts.download('en_US-lessac-medium');
    await tts.idle();
    expect((await tts.view()).status).toMatchObject({ state: 'no_voice', message: expect.stringContaining('The voice download failed: The voice server answered 503.') });
  });
});
