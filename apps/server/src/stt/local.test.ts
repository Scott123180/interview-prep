import { DEFAULT_STT_SETTINGS, type SttSettings } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { SttFailure } from './failures.ts';
import { createLocalStt, type LocalProbe } from './local.ts';
import type { SidecarHandle, SidecarLauncher } from './sidecar.ts';

type Reply = { status: number; json: unknown } | SttFailure | (() => Promise<{ status: number; json: unknown }>);

const TRANSCRIPT = { text: 'Um, hello there.', duration: 3.2, segments: [{ start: 0, end: 3, text: 'Um, hello there.' }], words: [{ start: 0, end: 0.4, word: 'Um,' }], model: 'small', device: 'cuda' };
const HEALTH = (state: string, extra: object = {}) => ({ status: 200, json: { state, model: 'small', device: state === 'ready' ? 'cuda' : null, error: null, ...extra } });

/** A launcher whose sidecars answer from `replies` (by path) and can be made to exit. */
function fakeLauncher(replies: Record<string, Reply[]> = {}, launchFailure?: SttFailure) {
  const launched: Array<{ settings: object; requests: Array<{ path: string; timeoutMs?: number; bytes?: number }>; exit: (code: number, detail?: string) => void; killed: boolean }> = [];
  const launcher: SidecarLauncher = {
    async launch(settings) {
      if (launchFailure) throw launchFailure;
      let exit: (value: { code: number | null; detail: string }) => void = () => undefined;
      const exited = new Promise<{ code: number | null; detail: string }>((resolve) => (exit = resolve));
      const record = { settings, requests: [] as Array<{ path: string; timeoutMs?: number; bytes?: number }>, exit: (code: number, detail = '') => exit({ code, detail }), killed: false };
      launched.push(record);
      const handle: SidecarHandle = {
        port: 1234,
        exited,
        async request(path, init) {
          record.requests.push({ path, timeoutMs: init?.timeoutMs, bytes: init?.body?.length });
          const queue = replies[path] ?? [];
          const reply = queue.length > 1 ? queue.shift()! : queue[0] ?? HEALTH('idle');
          if (reply instanceof SttFailure) throw reply;
          return typeof reply === 'function' ? reply() : reply;
        },
        kill() {
          record.killed = true;
          exit({ code: null, detail: '' });
        },
      };
      return handle;
    },
  };
  return { launcher, launched };
}

function setup(options: { replies?: Record<string, Reply[]>; probe?: Partial<LocalProbe>; settings?: Partial<SttSettings>; launchFailure?: SttFailure } = {}) {
  let settings: SttSettings = { ...DEFAULT_STT_SETTINGS, ...options.settings };
  const { launcher, launched } = fakeLauncher(options.replies, options.launchFailure);
  const probe: LocalProbe = { installed: async () => true, cached: async () => true, command: async () => 'uv sync --project /x', downloadedBytes: async () => 0, ...options.probe };
  const stt = createLocalStt({ settings: async () => settings, launcher, probe });
  return { stt, launched, setSettings: (s: Partial<SttSettings>) => (settings = { ...settings, ...s }) };
}

const AUDIO = new Uint8Array(8000);

describe('local speech to text: status without starting anything', () => {
  it('is not installed, with the setup command and what to press after it (025)', async () => {
    const { stt, launched } = setup({ probe: { installed: async () => false } });
    expect(await stt.status()).toMatchObject({ state: 'not_installed', command: 'uv sync --project /x', available: false, message: "Speech to text isn't set up yet. Run this command in a terminal, then press Check again." });
    expect(launched).toHaveLength(0);
  });

  it('needs a download when the model is not cached, with its size', async () => {
    const { stt } = setup({ probe: { cached: async () => false } });
    expect(await stt.status()).toMatchObject({ state: 'download_needed', downloadMb: 480, available: false });
  });

  it('is stopped and available otherwise', async () => {
    const { stt, launched } = setup();
    expect(await stt.status()).toMatchObject({ state: 'stopped', model: 'small', available: true });
    expect(launched).toHaveLength(0);
  });
});

describe('local speech to text: transcribe', () => {
  it('starts the sidecar on first use with the settings and returns the transcript', async () => {
    const { stt, launched } = setup({ settings: { model: 'base', device: 'cpu' }, replies: { '/transcribe': [{ status: 200, json: TRANSCRIPT }] } });
    const transcript = await stt.transcribe(AUDIO);
    expect(transcript).toMatchObject({ text: 'Um, hello there.', durationSec: 3.2, device: 'cuda', words: [{ start: 0, end: 0.4, word: 'Um,' }] });
    expect(transcript.elapsedMs).toBeGreaterThanOrEqual(0);
    expect(launched).toHaveLength(1);
    expect(launched[0]!.settings).toEqual({ model: 'base', device: 'cpu' });
    expect(launched[0]!.requests[0]).toMatchObject({ path: '/transcribe', bytes: 8000 });
  });

  it('reuses the running sidecar', async () => {
    const { stt, launched } = setup({ replies: { '/transcribe': [{ status: 200, json: TRANSCRIPT }] } });
    await stt.transcribe(AUDIO);
    await stt.transcribe(AUDIO);
    expect(launched).toHaveLength(1);
  });

  it('gives a time limit that grows with the recording size', async () => {
    const { stt, launched } = setup({ replies: { '/transcribe': [{ status: 200, json: TRANSCRIPT }] } });
    await stt.transcribe(new Uint8Array(80_000));
    await stt.transcribe(new Uint8Array(800_000));
    const [small, big] = launched[0]!.requests.map((r) => r.timeoutMs!);
    expect(big!).toBeGreaterThan(small!);
  });

  it('refuses plainly when not installed or not downloaded, without starting anything', async () => {
    const missing = setup({ probe: { installed: async () => false } });
    await expect(missing.stt.transcribe(AUDIO)).rejects.toMatchObject({ kind: 'not_installed', message: expect.stringContaining('uv sync --project /x') });
    const notCached = setup({ probe: { cached: async () => false } });
    await expect(notCached.stt.transcribe(AUDIO)).rejects.toMatchObject({ kind: 'download_needed' });
    expect([...missing.launched, ...notCached.launched]).toHaveLength(0);
  });

  it.each([
    [400, 'bad_audio'],
    [409, 'download_needed'],
    [500, 'no_gpu'],
  ])('maps a sidecar %i answer to a typed failure', async (status, kind) => {
    const { stt } = setup({ replies: { '/transcribe': [{ status, json: { error: { kind, message: 'nope' } } }] } });
    await expect(stt.transcribe(AUDIO)).rejects.toMatchObject({ kind });
  });

  it('reports a start failure as the status until the next attempt', async () => {
    const { stt } = setup({ launchFailure: new SttFailure('crashed', 'boom', 'Traceback') });
    await expect(stt.transcribe(AUDIO)).rejects.toMatchObject({ kind: 'crashed' });
    expect(await stt.status()).toMatchObject({ state: 'failed', available: true });
  });

  it('marks a crashed sidecar failed and starts a new one on the next use', async () => {
    const { stt, launched } = setup({ replies: { '/transcribe': [{ status: 200, json: TRANSCRIPT }] } });
    await stt.transcribe(AUDIO);
    launched[0]!.exit(139, 'Segmentation fault');
    await Promise.resolve();
    await new Promise((r) => setImmediate(r));
    expect(await stt.status()).toMatchObject({ state: 'failed', message: expect.stringContaining('stopped unexpectedly') });
    await stt.transcribe(AUDIO);
    expect(launched).toHaveLength(2);
  });

  it('stops a sidecar that timed out so the next use starts fresh', async () => {
    const { stt, launched } = setup({ replies: { '/transcribe': [new SttFailure('timeout', 'slow'), { status: 200, json: TRANSCRIPT }] } });
    await expect(stt.transcribe(AUDIO)).rejects.toMatchObject({ kind: 'timeout' });
    expect(launched[0]!.killed).toBe(true);
    await stt.transcribe(AUDIO);
    expect(launched).toHaveLength(2);
  });

  it('runs one transcription at a time', async () => {
    let release: () => void = () => undefined;
    let active = 0;
    let most = 0;
    const slow = () => {
      active += 1;
      most = Math.max(most, active);
      return new Promise<{ status: number; json: unknown }>((resolve) => (release = () => { active -= 1; resolve({ status: 200, json: TRANSCRIPT }); }));
    };
    const { stt } = setup({ replies: { '/transcribe': [slow] } });
    const first = stt.transcribe(AUDIO);
    const second = stt.transcribe(AUDIO);
    await new Promise((r) => setImmediate(r));
    release();
    await new Promise((r) => setImmediate(r));
    release();
    await Promise.all([first, second]);
    expect(most).toBe(1);
  });

  it('restarts with new settings when they changed since it started', async () => {
    const { stt, launched, setSettings } = setup({ replies: { '/transcribe': [{ status: 200, json: TRANSCRIPT }] } });
    await stt.transcribe(AUDIO);
    setSettings({ model: 'tiny' });
    await stt.transcribe(AUDIO);
    expect(launched).toHaveLength(2);
    expect(launched[0]!.killed).toBe(true);
    expect(launched[1]!.settings).toMatchObject({ model: 'tiny' });
  });
});

describe('local speech to text: running status, restart, download', () => {
  it('shows the sidecar health while it runs', async () => {
    const { stt } = setup({ replies: { '/transcribe': [{ status: 200, json: TRANSCRIPT }], '/health': [HEALTH('ready')] } });
    await stt.transcribe(AUDIO);
    expect(await stt.status()).toMatchObject({ state: 'ready', device: 'cuda', message: expect.stringContaining('GPU') });
  });

  it('restart stops and starts the sidecar', async () => {
    const { stt, launched } = setup();
    await stt.restart();
    await stt.restart();
    expect(launched).toHaveLength(2);
    expect(launched[0]!.killed).toBe(true);
  });

  it('download starts the sidecar and asks it to download', async () => {
    const { stt, launched } = setup({ probe: { cached: async () => false }, replies: { '/download': [HEALTH('downloading')], '/health': [HEALTH('downloading')] } });
    expect(await stt.download()).toMatchObject({ state: 'downloading', available: false });
    expect(launched[0]!.requests.map((r) => r.path)).toContain('/download');
  });

  it('reports download progress from the model cache, capped at the model size (025)', async () => {
    let bytes = 120 * 1024 * 1024;
    const { stt } = setup({ probe: { cached: async () => false, downloadedBytes: async () => bytes }, replies: { '/download': [HEALTH('downloading')], '/health': [HEALTH('downloading')] } });
    expect(await stt.download()).toMatchObject({ state: 'downloading', message: 'Downloading the small model… 120 of 480 MB', download: { receivedMb: 120, totalMb: 480 } });
    bytes = 600 * 1024 * 1024;
    expect((await stt.status()).download).toEqual({ receivedMb: 480, totalMb: 480 });
  });

  it('start at launch starts the sidecar only when it can run', async () => {
    const notCached = setup({ probe: { cached: async () => false } });
    await notCached.stt.start();
    expect(notCached.launched).toHaveLength(0);
    const ok = setup();
    await ok.stt.start();
    expect(ok.launched).toHaveLength(1);
  });

  it('stop kills the sidecar and leaves it stopped', async () => {
    const { stt, launched } = setup();
    await stt.start();
    await stt.stop();
    expect(launched[0]!.killed).toBe(true);
    expect(await stt.status()).toMatchObject({ state: 'stopped' });
  });
});
