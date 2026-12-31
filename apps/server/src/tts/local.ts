import type { InstalledVoice } from '@interview-prep/shared';
import { z } from 'zod';
import { createManagedSidecar, type SidecarHandle, type SidecarLauncher } from '../sidecar/index.ts';
import { type Fetcher, downloadVoice } from './download.ts';
import { crashed, isTtsFailure, notInstalled, TtsFailure, type TtsFailureKind } from './failures.ts';
import type { SynthesisRequest, TtsEngineStatus, TtsProvider } from './provider.ts';
import { scanVoices } from './voices.ts';

export interface LocalTtsOptions {
  /** The voices folder, `~` expanded. */
  voicesDir: () => Promise<string>;
  launcher: SidecarLauncher<{ voicesDir: string }>;
  /** File checks: the venv's piper package, and the setup command. */
  probe: { installed(): Promise<boolean>; command(): Promise<string> };
  fetch: Fetcher;
}

const SidecarError = z.object({ error: z.object({ kind: z.string(), message: z.string() }) });
const SidecarHealth = z.object({ state: z.string(), error: z.object({ message: z.string() }).nullable() });

const HEALTH_MS = 3000;
/** Room for loading a voice (a few seconds on first use), plus time per character. */
const synthesisLimit = (text: string) => 60_000 + text.length * 50;
const NOT_INSTALLED = "Voices aren't set up yet. Run this command in a terminal, then press Check again.";

function sidecarFailure(status: number, json: unknown): TtsFailure {
  const parsed = SidecarError.safeParse(json);
  const kind = parsed.success ? parsed.data.error.kind : 'failed';
  const message = parsed.success ? parsed.data.error.message : `The voice engine answered ${status}.`;
  if (kind === 'voice_missing') return new TtsFailure('voice_missing', "That voice's files are not in the voices folder. Pick another in Settings › Voices.", message);
  if (kind === 'bad_text') return new TtsFailure('bad_text', 'That text cannot be spoken.', message);
  return new TtsFailure('failed' satisfies TtsFailureKind, `The voice engine failed: ${message}`);
}

/** The local Piper sidecar as a managed child process (spec FR-002, FR-003). */
export function createLocalTts(options: LocalTtsOptions): TtsProvider {
  const { launcher, probe } = options;
  const sidecar = createManagedSidecar<{ voicesDir: string }>({
    key: (s) => s.voicesDir,
    crashed,
    async launch(settings) {
      try {
        return await launcher.launch(settings);
      } catch (error) {
        if (isTtsFailure(error) && error.kind === 'not_installed') throw notInstalled(await probe.command());
        throw error;
      }
    },
  });
  let queue: Promise<unknown> = Promise.resolve();

  async function ensure(): Promise<SidecarHandle> {
    if (!(await probe.installed())) throw notInstalled(await probe.command());
    return sidecar.ensure({ voicesDir: await options.voicesDir() });
  }

  async function run(request: SynthesisRequest): Promise<Uint8Array> {
    const handle = await ensure();
    const body = new TextEncoder().encode(JSON.stringify(request));
    try {
      const reply = await handle.request('/synthesize', { method: 'POST', body, contentType: 'application/json', timeoutMs: synthesisLimit(request.text) });
      if (reply.status !== 200 || !reply.bytes) throw sidecarFailure(reply.status, reply.json);
      return reply.bytes;
    } catch (error) {
      if (isTtsFailure(error) && (error.kind === 'timeout' || error.kind === 'crashed')) await sidecar.fail(error, handle);
      throw error;
    }
  }

  function synthesize(request: SynthesisRequest): Promise<Uint8Array> {
    const next = queue.then(() => run(request));
    queue = next.catch(() => undefined);
    return next;
  }

  async function runningStatus(handle: SidecarHandle): Promise<TtsEngineStatus> {
    const health = await handle.request('/health', { timeoutMs: HEALTH_MS }).then((r) => SidecarHealth.parse(r.json), () => undefined);
    if (!health) return { state: 'failed', message: 'The voice engine is not answering. Press Restart.' };
    if (health.state === 'failed') return { state: 'failed', message: health.error?.message ?? 'The voice engine failed.' };
    return { state: 'ready', message: 'Ready' };
  }

  async function status(): Promise<TtsEngineStatus> {
    if (!(await probe.installed())) return { state: 'not_installed', message: NOT_INSTALLED, command: await probe.command() };
    const running = sidecar.current();
    if (running) return runningStatus(running);
    if (sidecar.isLaunching()) return { state: 'starting', message: 'Starting the voice engine…' };
    const failure = sidecar.failure();
    if (failure) return { state: 'failed', message: failure.message };
    return { state: 'stopped', message: 'Stopped. It starts when something is first spoken.' };
  }

  async function start(): Promise<void> {
    await ensure().catch(() => undefined);
  }

  return {
    id: 'local',
    status,
    voices: async (): Promise<InstalledVoice[]> => scanVoices(await options.voicesDir()),
    synthesize,
    download: async (voice, onProgress) => downloadVoice(voice, await options.voicesDir(), { fetch: options.fetch, onProgress }),
    start,
    restart: async () => {
      await sidecar.stop();
      await start();
    },
    stop: () => sidecar.stop(),
  };
}
