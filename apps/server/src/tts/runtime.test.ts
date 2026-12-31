import { readdir, readFile } from 'node:fs/promises';
import { DEFAULT_TTS_SETTINGS } from '@interview-prep/shared';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { createFakeTts, type FakeTtsScript } from './fake.ts';
import type { TtsProvider } from './provider.ts';
import { createTtsRuntime, DownloadRunningError } from './runtime.ts';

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

  it('says no English voice is installed when only other languages are there, and lists none of them (025)', async () => {
    const { tts } = await setup({ voices: ['de_DE-thorsten-medium'] });
    const view = await tts.view();
    expect(view.status).toMatchObject({ state: 'no_voice', available: false, message: 'No English voice is installed. Pick a voice below to download it.' });
    expect(view.voices).toEqual([]);
  });

  it('lists only English voices when other languages are in the folder too (025)', async () => {
    const { tts } = await setup({ voices: ['de_DE-thorsten-medium', 'en_GB-alan-low', 'en_US-lessac-medium', 'fr_FR-siwis-medium'] });
    expect((await tts.view()).voices.map((v) => v.id)).toEqual(['en_GB-alan-low', 'en_US-lessac-medium']);
  });

  it('never speaks with a non-English voice set by hand, and says why (025)', async () => {
    const { tts } = await setup({ voices: ['de_DE-thorsten-medium', 'en_US-lessac-medium'] });
    await tts.save({ coachVoice: 'de_DE-thorsten-medium' });
    expect((await tts.view()).status.roles.coach).toEqual({ voice: null, problem: "The coach voice de_DE-thorsten-medium isn't an English voice. Pick another in Settings › Voices." });
    await expect(tts.speak({ text: 'Hi.', role: 'coach' })).rejects.toMatchObject({ kind: 'voice_missing' });
  });

  it('shows the defaults (025)', async () => {
    const { tts } = await setup();
    expect((await tts.view()).defaults).toEqual(DEFAULT_TTS_SETTINGS);
  });

  it('is unavailable when the interviewer voice picked by hand is gone', async () => {
    const { tts } = await setup();
    await tts.save({ interviewerVoice: 'en_GB-alan-low' });
    expect((await tts.view()).status).toMatchObject({ state: 'ready', available: false, roles: { interviewer: { voice: null, problem: expect.stringContaining('en_GB-alan-low') } } });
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

/** A fake whose download waits until `finish` (or fails with `fail`), reporting 5 of 63 MB first. */
function gatedDownloads(voices: string[] = []) {
  const fake = createFakeTts({ voices });
  const gate = { finish: () => undefined as void, fail: (_e: Error) => undefined as void };
  const provider: TtsProvider = { ...fake, download: async (voice, onProgress) => {
    onProgress(5 * 1024 * 1024, 63 * 1024 * 1024);
    await new Promise<void>((resolve, reject) => Object.assign(gate, { finish: resolve, fail: reject }));
    await fake.download(voice, onProgress);
  } };
  return { provider, gate };
}

describe('voice runtime: pick a voice to download it (025)', () => {
  it('downloads a picked voice that is not installed, then saves it for the role', async () => {
    const { provider, gate } = gatedDownloads(['en_US-lessac-medium']);
    const { tts, dir } = await setup(undefined, provider);
    const during = await tts.save({ interviewerVoice: 'en_US-ryan-medium', speed: 1.2 });
    expect(during.status.download).toEqual({ voice: 'en_US-ryan-medium', receivedMb: 5, totalMb: 63, roles: ['interviewer'] });
    expect(during.status.message).toBe('Downloading Ryan (US English, medium)… 5 of 63 MB');
    expect(during.settings).toMatchObject({ interviewerVoice: 'auto', speed: 1.2 });
    gate.finish();
    await tts.idle();
    const after = await tts.view();
    expect(after.settings.interviewerVoice).toBe('en_US-ryan-medium');
    expect(after.status.roles.interviewer.voice).toBe('en_US-ryan-medium');
    expect(await readFile(join(dir, 'tts.yaml'), 'utf8')).toContain('interviewer_voice: en_US-ryan-medium');
  });

  it('keeps the old voice and reports why when the download fails', async () => {
    const { provider, gate } = gatedDownloads(['en_US-lessac-medium']);
    const { tts } = await setup(undefined, provider);
    await tts.save({ coachVoice: 'en_US-ryan-medium' });
    gate.fail(new Error('The voice server answered 503.'));
    await tts.idle();
    const view = await tts.view();
    expect(view.settings.coachVoice).toBe('auto');
    expect(view.status.message).toContain('The voice download failed: The voice server answered 503.');
  });

  it('gives the voice to both roles when the second picks it while it downloads', async () => {
    const { provider, gate } = gatedDownloads(['en_US-lessac-medium']);
    const { tts } = await setup(undefined, provider);
    await tts.save({ interviewerVoice: 'en_US-ryan-medium' });
    expect((await tts.save({ coachVoice: 'en_US-ryan-medium' })).status.download?.roles).toEqual(['interviewer', 'coach']);
    gate.finish();
    await tts.idle();
    expect((await tts.view()).settings).toMatchObject({ interviewerVoice: 'en_US-ryan-medium', coachVoice: 'en_US-ryan-medium' });
  });

  it('refuses a different voice while one downloads, saving nothing', async () => {
    const { provider, gate } = gatedDownloads(['en_US-lessac-medium']);
    const { tts } = await setup(undefined, provider);
    await tts.save({ interviewerVoice: 'en_US-ryan-medium' });
    await expect(tts.save({ coachVoice: 'en_US-amy-medium', speed: 0.8 })).rejects.toBeInstanceOf(DownloadRunningError);
    expect((await tts.view()).settings).toMatchObject({ coachVoice: 'auto', speed: 1 });
    gate.finish();
    await tts.idle();
  });

  it('lets a later pick of an installed voice win over a role waiting for a download', async () => {
    const { provider, gate } = gatedDownloads(['en_US-lessac-medium']);
    const { tts } = await setup(undefined, provider);
    await tts.save({ interviewerVoice: 'en_US-ryan-medium' });
    expect((await tts.save({ interviewerVoice: 'en_US-lessac-medium' })).status.download?.roles).toEqual([]);
    gate.finish();
    await tts.idle();
    expect((await tts.view()).settings.interviewerVoice).toBe('en_US-lessac-medium');
  });

  it('saves an installed voice at once, without downloading', async () => {
    const { tts } = await setup();
    const view = await tts.save({ coachVoice: 'en_US-lessac-medium' });
    expect(view.settings.coachVoice).toBe('en_US-lessac-medium');
    expect(view.status.download).toBeUndefined();
  });
});

describe('voice runtime: restore defaults (025)', () => {
  it('restores voices, speed and start at launch, keeps the folder and the voices, and cancels a waiting pick', async () => {
    const { provider, gate } = gatedDownloads(['en_US-lessac-medium', 'en_US-amy-medium']);
    const { tts } = await setup(undefined, provider);
    await tts.save({ coachVoice: 'en_US-amy-medium', speed: 1.2, startAtLaunch: true, voicesDir: '/srv/voices' });
    await tts.save({ interviewerVoice: 'en_US-ryan-medium' });
    const view = await tts.restoreDefaults();
    expect(view.settings).toEqual({ ...DEFAULT_TTS_SETTINGS, voicesDir: '/srv/voices' });
    expect(view.voices.map((v) => v.id)).toEqual(['en_US-amy-medium', 'en_US-lessac-medium']);
    gate.finish();
    await tts.idle();
    expect((await tts.view()).settings.interviewerVoice).toBe('auto');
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
    await gone.tts.save({ coachVoice: 'en_GB-alan-low' });
    await expect(gone.tts.speak({ text: 'Hi.', role: 'coach' })).rejects.toMatchObject({ kind: 'voice_missing', message: expect.stringContaining('en_GB-alan-low') });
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
