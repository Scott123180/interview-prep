import { STT_AVAILABLE_STATES, STT_MODELS, type SttSettings, type SttState, type SttStatus, type Transcript } from '@interview-prep/shared';
import { z } from 'zod';
import { crashed, downloadNeeded, isSttFailure, notInstalled, SttFailure, type SttFailureKind } from './failures.ts';
import type { SttProvider } from './provider.ts';
import type { SidecarHandle, SidecarLauncher } from './sidecar.ts';

/** File checks the local provider makes before starting anything (research R3, R4). */
export interface LocalProbe {
  installed(): Promise<boolean>;
  cached(model: string): Promise<boolean>;
  command(): Promise<string>;
}

export interface LocalSttOptions {
  settings: () => Promise<SttSettings>;
  launcher: SidecarLauncher;
  probe: LocalProbe;
}

const SidecarTranscript = z.object({
  text: z.string(),
  duration: z.number().min(0),
  segments: z.array(z.object({ start: z.number(), end: z.number(), text: z.string() })),
  words: z.array(z.object({ start: z.number(), end: z.number(), word: z.string() })),
  model: z.string(),
  device: z.enum(['cuda', 'cpu']),
});
const SidecarHealth = z.object({ state: z.string(), device: z.enum(['cuda', 'cpu']).nullable(), error: z.object({ message: z.string() }).nullable() });
const SidecarError = z.object({ error: z.object({ kind: z.string(), message: z.string() }) });

const HEALTH_MS = 3000;
/** Room for loading a model, plus time proportional to the recording (about 1 s per 8 KB of Opus). */
const transcribeLimit = (bytes: number) => 120_000 + Math.ceil(bytes / 8);
const sizeOf = (model: string) => STT_MODELS.find((m) => m.id === model)?.sizeMb ?? 0;
const NOT_INSTALLED = "Speech to text isn't set up yet. Run this command in a terminal, then press Restart.";
const DEVICE_LABEL = { cuda: 'GPU', cpu: 'CPU' } as const;

function status(state: SttState, message: string, settings: SttSettings, extra: Partial<SttStatus> = {}): SttStatus {
  return { state, message, model: settings.model, device: null, available: STT_AVAILABLE_STATES.includes(state), ...extra };
}

function sidecarFailure(code: number, json: unknown): SttFailure {
  const parsed = SidecarError.safeParse(json);
  const kind = parsed.success ? parsed.data.error.kind : 'failed';
  const message = parsed.success ? parsed.data.error.message : `Speech to text answered ${code}.`;
  const known: SttFailureKind[] = ['bad_audio', 'download_needed', 'downloading', 'no_gpu'];
  if (kind === 'bad_audio') return new SttFailure('bad_audio', 'The recording could not be read. Try recording again.', message);
  return new SttFailure(known.includes(kind as SttFailureKind) ? (kind as SttFailureKind) : 'failed', message);
}

const toTranscript = (json: unknown, elapsedMs: number): Transcript => {
  const t = SidecarTranscript.parse(json);
  return { text: t.text, durationSec: t.duration, segments: t.segments, words: t.words, model: t.model, device: t.device, elapsedMs };
};

/** The local faster-whisper sidecar as a managed child process (spec FR-002 to FR-007). */
export function createLocalStt(options: LocalSttOptions): SttProvider {
  const { launcher, probe } = options;
  let handle: SidecarHandle | undefined;
  let launchedWith = '';
  let launching: Promise<SidecarHandle> | undefined;
  let lastFailure: SttFailure | undefined;
  let queue: Promise<unknown> = Promise.resolve();

  const key = (s: SttSettings) => `${s.model}/${s.device}`;

  function watch(started: SidecarHandle): void {
    void started.exited.then(({ detail }) => {
      if (handle !== started) return;
      handle = undefined;
      lastFailure = crashed(detail);
    });
  }

  async function stop(): Promise<void> {
    const current = handle ?? (await launching?.catch(() => undefined));
    handle = undefined;
    if (current) {
      current.kill();
      await current.exited;
    }
    lastFailure = undefined;
  }

  async function launch(settings: SttSettings): Promise<SidecarHandle> {
    try {
      const started = await launcher.launch({ model: settings.model, device: settings.device });
      handle = started;
      launchedWith = key(settings);
      lastFailure = undefined;
      watch(started);
      return started;
    } catch (error) {
      if (!isSttFailure(error)) throw error;
      lastFailure = error.kind === 'not_installed' ? notInstalled(await probe.command()) : error;
      throw lastFailure;
    } finally {
      launching = undefined;
    }
  }

  async function ensure(settings: SttSettings): Promise<SidecarHandle> {
    if (handle && launchedWith !== key(settings)) await stop();
    if (handle) return handle;
    launching ??= launch(settings);
    return launching;
  }

  /** Refuse before starting anything when the files say it cannot work (D-244). */
  async function check(settings: SttSettings): Promise<void> {
    if (!(await probe.installed())) throw notInstalled(await probe.command());
    if (!(await probe.cached(settings.model))) throw downloadNeeded(settings.model, sizeOf(settings.model));
  }

  async function runTranscription(audio: Uint8Array): Promise<Transcript> {
    const settings = await options.settings();
    await check(settings);
    const sidecar = await ensure(settings);
    const started = performance.now();
    try {
      const { status: code, json } = await sidecar.request('/transcribe', { method: 'POST', body: audio, timeoutMs: transcribeLimit(audio.length) });
      if (code !== 200) throw sidecarFailure(code, json);
      return toTranscript(json, Math.round(performance.now() - started));
    } catch (error) {
      if (isSttFailure(error) && (error.kind === 'timeout' || error.kind === 'crashed')) {
        if (handle === sidecar) await stop();
        lastFailure = error;
      }
      throw error;
    }
  }

  function transcribe(audio: Uint8Array): Promise<Transcript> {
    const run = queue.then(() => runTranscription(audio));
    queue = run.catch(() => undefined);
    return run;
  }

  async function runningStatus(sidecar: SidecarHandle, settings: SttSettings): Promise<SttStatus> {
    const health = await sidecar.request('/health', { timeoutMs: HEALTH_MS }).then((r) => SidecarHealth.parse(r.json), () => undefined);
    if (!health) return status('failed', 'Speech to text is not answering. Press Restart.', settings);
    if (health.state === 'downloading') return status('downloading', `Downloading the ${settings.model} model (about ${sizeOf(settings.model)} MB)…`, settings);
    if (health.state === 'failed') return status('failed', health.error?.message ?? 'Speech to text failed.', settings);
    if (health.state === 'loading') return status('loading', `Loading the ${settings.model} model…`, settings);
    if (!(await probe.cached(settings.model))) return status('download_needed', downloadNeeded(settings.model, sizeOf(settings.model)).message, settings, { downloadMb: sizeOf(settings.model) });
    if (health.state === 'ready' && health.device) return status('ready', `Ready · ${settings.model} on the ${DEVICE_LABEL[health.device]}`, settings, { device: health.device });
    return status('ready', `Running · the ${settings.model} model loads at your first recording`, settings);
  }

  async function currentStatus(): Promise<SttStatus> {
    const settings = await options.settings();
    if (!(await probe.installed())) return status('not_installed', NOT_INSTALLED, settings, { command: await probe.command() });
    if (handle) return runningStatus(handle, settings);
    if (launching) return status('starting', 'Starting speech to text…', settings);
    if (!(await probe.cached(settings.model))) return status('download_needed', downloadNeeded(settings.model, sizeOf(settings.model)).message, settings, { downloadMb: sizeOf(settings.model) });
    if (lastFailure) return status('failed', lastFailure.message, settings);
    return status('stopped', 'Stopped. It starts when you first record.', settings);
  }

  async function start(): Promise<SttStatus> {
    const settings = await options.settings();
    if ((await probe.installed()) && (await probe.cached(settings.model))) await ensure(settings).catch(() => undefined);
    return currentStatus();
  }

  async function download(): Promise<SttStatus> {
    const settings = await options.settings();
    if (!(await probe.installed())) return currentStatus();
    const sidecar = await ensure(settings).catch(() => undefined);
    await sidecar?.request('/download', { method: 'POST' }).catch(() => undefined);
    return currentStatus();
  }

  async function restart(): Promise<SttStatus> {
    await stop();
    return start();
  }

  return { id: 'local', status: currentStatus, start, transcribe, download, restart, stop };
}
