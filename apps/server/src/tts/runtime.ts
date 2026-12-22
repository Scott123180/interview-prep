import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OFFERED_VOICES, type SpeakRequest, speakableText, TTS_ENGINE_STATES, type TtsSettings, type TtsSettingsPatch, type TtsStatus, type TtsView } from '@interview-prep/shared';
import type { AppEnv } from '../app.ts';
import { findUv, hasPackage, processLauncher, type SidecarFailures, type SidecarLauncher, sidecarPython, uvSyncCommand } from '../sidecar/index.ts';
import { createSpeechCache, speechCacheDir } from './cache.ts';
import type { Fetcher } from './download.ts';
import { createFakeTts, type FakeTtsScript, loadFakeTtsScript } from './fake.ts';
import { badText, crashed, TtsFailure, timedOut } from './failures.ts';
import { createLocalTts } from './local.ts';
import type { TtsEngineStatus, TtsProvider } from './provider.ts';
import { expandHome, loadTtsSettings, saveTtsSettings, TTS_DEFAULTS_FILE } from './settings.ts';
import { resolveRoles } from './voices.ts';

export const TTS_SIDECAR_DIR = fileURLToPath(new URL('../../../../sidecars/tts', import.meta.url));

export interface TtsRuntimeOptions {
  /** TTS_PROVIDER=fake selects the fake provider; TTS_FAKE_SCRIPT names its YAML script. */
  env: AppEnv;
  homeDir: string;
  personalFile: string;
  defaultsFile?: string;
  /** Where synthesized audio is cached (default `$XDG_CACHE_HOME/interview-prep/tts`). */
  cacheDir?: string;
  sidecarDir?: string;
  launcher?: SidecarLauncher<{ voicesDir: string }>;
  fetch?: Fetcher;
  /** Tests inject a provider directly. */
  provider?: TtsProvider;
}

export interface TtsRuntime {
  readonly testMode: boolean;
  view(): Promise<TtsView>;
  save(patch: TtsSettingsPatch): Promise<TtsView>;
  restart(): Promise<TtsView>;
  /** Start downloading one offered voice in the background (one at a time). */
  download(voice: string): Promise<TtsView>;
  speak(request: SpeakRequest): Promise<Uint8Array>;
  startIfWanted(): Promise<void>;
  /** Resolves when no download is running (tests). */
  idle(): Promise<void>;
  close(): Promise<void>;
}

const TTS_FAILURES: SidecarFailures = { notInstalled: (message, detail) => new TtsFailure('not_installed', message, detail), crashed, timedOut };
const MB = 1024 * 1024;
const mb = (bytes: number) => Math.round(bytes / MB);

function sidecarLauncher(sidecarDir: string, env: AppEnv): SidecarLauncher<{ voicesDir: string }> {
  return processLauncher({
    failures: TTS_FAILURES,
    command: ({ voicesDir }) => ({ argv: [sidecarPython(sidecarDir), '-m', 'tts_sidecar', '--voices-dir', voicesDir], cwd: join(sidecarDir, 'src'), env: { ...env, PYTHONUNBUFFERED: '1' } }),
  });
}

async function chooseProvider(options: TtsRuntimeOptions, voicesDir: () => Promise<string>): Promise<TtsProvider> {
  if (options.provider) return options.provider;
  if (options.env.TTS_PROVIDER === 'fake') return createFakeTts(options.env.TTS_FAKE_SCRIPT ? await loadFakeTtsScript(options.env.TTS_FAKE_SCRIPT) : undefined);
  const dir = options.sidecarDir ?? TTS_SIDECAR_DIR;
  const probe = {
    installed: () => hasPackage(dir, ['piper_tts']),
    command: async () => uvSyncCommand(dir, { uv: (await findUv(options.env, options.homeDir)) !== undefined }),
  };
  return createLocalTts({ voicesDir, launcher: options.launcher ?? sidecarLauncher(dir, options.env), probe, fetch: options.fetch ?? ((url) => fetch(url)) });
}

export type { FakeTtsScript };

/** Voices for the app: settings files, the provider, role resolution, downloads, the cache (spec FR-001 to FR-008). */
export async function createTtsRuntime(options: TtsRuntimeOptions): Promise<TtsRuntime> {
  const files = { defaultsFile: options.defaultsFile ?? TTS_DEFAULTS_FILE, personalFile: options.personalFile };
  const settings = async () => (await loadTtsSettings(files)).settings;
  const voicesDir = async () => expandHome((await settings()).voicesDir, options.homeDir);
  const provider = await chooseProvider(options, voicesDir);
  const cache = createSpeechCache(options.cacheDir ?? speechCacheDir(options.env, options.homeDir));
  const downloads = createDownloads(provider);

  async function status(current: TtsSettings): Promise<{ status: TtsStatus; voices: TtsView['voices'] }> {
    const [engine, voices] = await Promise.all([provider.status(), provider.voices()]);
    return { status: combineStatus(engine, voices, current, { progress: downloads.progress(), error: downloads.error() }), voices };
  }

  async function view(): Promise<TtsView> {
    const loaded = await loadTtsSettings(files);
    const { status: current, voices } = await status(loaded.settings);
    const offered = OFFERED_VOICES.map((v) => ({ ...v, installed: voices.some((i) => i.id === v.id) }));
    return { testMode: provider.id === 'fake', status: current, settings: loaded.settings, voices, offered, personalFile: files.personalFile, configErrors: loaded.errors };
  }

  async function speak(request: SpeakRequest): Promise<Uint8Array> {
    const text = speakableText(request.text);
    if (!/[\p{L}\p{N}]/u.test(text)) throw badText('There is nothing to say in that text.');
    const current = await settings();
    const { status: now } = await status(current);
    const role = now.roles[request.role];
    if (role.voice === null) throw new TtsFailure(now.state === 'no_voice' ? 'no_voice' : 'voice_missing', role.problem ?? 'No voice.');
    const key = cache.key(role.voice, current.speed, text);
    const hit = await cache.get(key);
    if (hit) return hit;
    const audio = await provider.synthesize({ text, voice: role.voice, speed: current.speed });
    await cache.put(key, audio).catch((error: unknown) => console.warn('Caching synthesized speech failed', error));
    return audio;
  }

  async function save(patch: TtsSettingsPatch): Promise<TtsView> {
    const before = await voicesDir();
    await saveTtsSettings(files.personalFile, patch);
    if ((await voicesDir()) !== before) await provider.stop();
    return view();
  }

  return {
    testMode: provider.id === 'fake',
    view,
    save,
    speak,
    restart: async () => (await provider.restart(), view()),
    download: async (voice) => (downloads.start(voice), view()),
    startIfWanted: async () => void ((await settings()).startAtLaunch && (await provider.start())),
    idle: () => downloads.idle(),
    close: () => provider.stop(),
  };
}

type DownloadState = { progress: TtsStatus['download']; error: string | undefined };

/** The engine's state with the voices, the roles and a running or failed download (data-model.md TtsStatus). */
function combineStatus(engine: TtsEngineStatus, voices: TtsView['voices'], current: TtsSettings, download: DownloadState): TtsStatus {
  const roles = resolveRoles(current, voices);
  const failed = download.error ? `The voice download failed: ${download.error} ` : '';
  const noVoice = !voices.some((v) => v.english) && current.interviewerVoice === 'auto';
  const { progress } = download;
  let state: TtsStatus['state'] = engine.state;
  let message = engine.message;
  if (engine.state === 'not_installed') state = 'not_installed';
  else if (progress) [state, message] = ['downloading', `Downloading ${progress.voice}… ${progress.receivedMb} of ${progress.totalMb} MB`];
  else if (noVoice) [state, message] = ['no_voice', `${failed}No English voice is installed. Download one below.`];
  else message = `${failed}${message}`;
  const available = TTS_ENGINE_STATES.includes(state) && roles.interviewer.voice !== null;
  return { state, message, ...(engine.command ? { command: engine.command } : {}), ...(progress ? { download: progress } : {}), roles, available };
}

/** One background voice download at a time, its progress and its last error. */
function createDownloads(provider: TtsProvider) {
  let running: Promise<void> | undefined;
  let progress: { voice: string; receivedMb: number; totalMb: number } | undefined;
  let error: string | undefined;
  return {
    start(voice: string) {
      if (running) return;
      error = undefined;
      progress = { voice, receivedMb: 0, totalMb: OFFERED_VOICES.find((v) => v.id === voice)?.sizeMb ?? 0 };
      running = provider
        .download(voice, (received, total) => (progress = { voice, receivedMb: mb(received), totalMb: mb(total) }))
        .catch((e: unknown) => void (error = (e as Error).message))
        .finally(() => {
          running = undefined;
          progress = undefined;
        });
    },
    progress: () => progress,
    error: () => error,
    idle: async () => void (await running),
  };
}
