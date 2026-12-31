import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OFFERED_VOICES, type SpeakRequest, speakableText, type SpeechRole, TTS_ENGINE_STATES, type TtsSettings, type TtsSettingsPatch, type TtsStatus, type TtsView } from '@interview-prep/shared';
import type { AppEnv } from '../app.ts';
import { findUv, hasPackage, processLauncher, type SidecarFailures, type SidecarLauncher, sidecarPython, uvSyncCommand } from '../sidecar/index.ts';
import { createSpeechCache, speechCacheDir } from './cache.ts';
import type { Fetcher } from './download.ts';
import { createFakeTts, type FakeTtsScript, loadFakeTtsScript } from './fake.ts';
import { badText, crashed, TtsFailure, timedOut } from './failures.ts';
import { createLocalTts } from './local.ts';
import type { TtsEngineStatus, TtsProvider } from './provider.ts';
import { expandHome, loadTtsSettings, resetTtsSettings, saveTtsSettings, TTS_DEFAULTS_FILE, ttsDefaults } from './settings.ts';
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
  /** Save a patch; a role voice that is offered but not installed is downloaded first and saved when it arrives (025, D-433). */
  save(patch: TtsSettingsPatch): Promise<TtsView>;
  /** Voices, speed and start at launch back to the defaults; the voices folder stays (025). */
  restoreDefaults(): Promise<TtsView>;
  restart(): Promise<TtsView>;
  /** Start downloading one offered voice in the background (one at a time). */
  download(voice: string): Promise<TtsView>;
  speak(request: SpeakRequest): Promise<Uint8Array>;
  startIfWanted(): Promise<void>;
  /** Resolves when no download is running (tests). */
  idle(): Promise<void>;
  close(): Promise<void>;
}

/** A pick of a voice to download while a different voice is downloading (409 `download_running`). */
export class DownloadRunningError extends Error {
  constructor() {
    super('Another voice is downloading. Wait for it to finish.');
  }
}

const ROLE_KEYS = { interviewer: 'interviewerVoice', coach: 'coachVoice' } as const satisfies Record<SpeechRole, keyof TtsSettings>;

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
  const downloads = createDownloads(provider, (voice, roles) => saveTtsSettings(files.personalFile, Object.fromEntries(roles.map((r) => [ROLE_KEYS[r], voice]))));

  async function status(current: TtsSettings, download: DownloadState = { progress: downloads.progress(), error: downloads.error() }): Promise<{ status: TtsStatus; voices: TtsView['voices'] }> {
    const [engine, voices] = await Promise.all([provider.status(), provider.voices()]);
    return { status: combineStatus(engine, voices, current, download), voices };
  }

  async function view(): Promise<TtsView> {
    // The download is read before the settings: one that ends meanwhile still shows (and keeps the
    // screen polling) rather than leaving settings read before its voice was saved (025).
    const download = { progress: downloads.progress(), error: downloads.error() };
    const loaded = await loadTtsSettings(files);
    const { status: current, voices } = await status(loaded.settings, download);
    const offered = OFFERED_VOICES.map((v) => ({ ...v, installed: voices.some((i) => i.id === v.id) }));
    const english = voices.filter((v) => v.english);
    return { testMode: provider.id === 'fake', status: current, settings: loaded.settings, defaults: await ttsDefaults(files), voices: english, offered, personalFile: files.personalFile, configErrors: loaded.errors };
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

  /** Split off the role voices that must be downloaded first; refuse a second, different download. */
  async function pendingPicks(patch: TtsSettingsPatch): Promise<{ voice: string; roles: SpeechRole[] } | undefined> {
    const installed = await provider.voices();
    const wanted = (Object.keys(ROLE_KEYS) as SpeechRole[]).filter((r) => {
      const id = patch[ROLE_KEYS[r]];
      return OFFERED_VOICES.some((v) => v.id === id) && !installed.some((v) => v.id === id);
    });
    if (wanted.length === 0) return undefined;
    const voices = new Set(wanted.map((r) => patch[ROLE_KEYS[r]] as string));
    const running = downloads.progress()?.voice;
    if (voices.size > 1 || (running && !voices.has(running))) throw new DownloadRunningError();
    return { voice: [...voices][0]!, roles: wanted };
  }

  async function save(patch: TtsSettingsPatch): Promise<TtsView> {
    const pick = await pendingPicks(patch);
    const rest: TtsSettingsPatch = { ...patch };
    for (const role of pick?.roles ?? []) delete rest[ROLE_KEYS[role]];
    // A role saved directly now no longer waits for a download: the newer pick wins.
    downloads.dropRoles((Object.keys(ROLE_KEYS) as SpeechRole[]).filter((r) => rest[ROLE_KEYS[r]] !== undefined));
    const before = await voicesDir();
    await saveTtsSettings(files.personalFile, rest);
    if ((await voicesDir()) !== before) await provider.stop();
    if (pick) downloads.start(pick.voice, pick.roles);
    return view();
  }

  async function restoreDefaults(): Promise<TtsView> {
    downloads.forgetRoles();
    await resetTtsSettings(files.personalFile);
    return view();
  }

  return {
    testMode: provider.id === 'fake',
    view,
    save,
    restoreDefaults,
    speak,
    restart: async () => (await provider.restart(), view()),
    download: async (voice) => (downloads.start(voice, []), view()),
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
  else if (progress) [state, message] = ['downloading', `Downloading ${OFFERED_VOICES.find((v) => v.id === progress.voice)?.label ?? progress.voice}… ${progress.receivedMb} of ${progress.totalMb} MB`];
  else if (noVoice) [state, message] = ['no_voice', `${failed}No English voice is installed. Pick a voice below to download it.`];
  else message = `${failed}${message}`;
  const available = TTS_ENGINE_STATES.includes(state) && roles.interviewer.voice !== null;
  return { state, message, ...(engine.command ? { command: engine.command } : {}), ...(progress ? { download: progress } : {}), roles, available };
}

type Assign = (voice: string, roles: SpeechRole[]) => Promise<void>;
type Progress = NonNullable<TtsStatus['download']>;

/** One background voice download at a time, its progress, the roles waiting for it and its last error. */
function createDownloads(provider: TtsProvider, assign: Assign) {
  let running: Promise<void> | undefined;
  let progress: Progress | undefined;
  let error: string | undefined;
  const run = async (voice: string) => {
    await provider.download(voice, (received, total) => progress && (progress = { ...progress, receivedMb: mb(received), totalMb: mb(total) }));
    if (progress && progress.roles.length > 0) await assign(voice, progress.roles);
  };
  return {
    start(voice: string, roles: SpeechRole[]) {
      if (running) {
        if (progress?.voice === voice) progress = { ...progress, roles: [...new Set([...progress.roles, ...roles])] };
        return;
      }
      error = undefined;
      progress = { voice, receivedMb: 0, totalMb: OFFERED_VOICES.find((v) => v.id === voice)?.sizeMb ?? 0, roles };
      running = run(voice)
        .catch((e: unknown) => void (error = (e as Error).message))
        .finally(() => {
          running = undefined;
          progress = undefined;
        });
    },
    /** A restore of the defaults: the voice still downloads but no role takes it. */
    forgetRoles: () => void (progress &&= { ...progress, roles: [] }),
    /** Roles given another voice while this one downloads stop waiting for it. */
    dropRoles: (roles: SpeechRole[]) => void (progress &&= { ...progress, roles: progress.roles.filter((r) => !roles.includes(r)) }),
    progress: () => progress,
    error: () => error,
    idle: async () => void (await running),
  };
}
