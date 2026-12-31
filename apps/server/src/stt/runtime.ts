import { join } from 'node:path';
import { STT_MODELS, type SttSettings, type SttSettingsPatch, type SttView, type Transcript } from '@interview-prep/shared';
import type { AppEnv } from '../app.ts';
import { createFakeStt, type FakeSttScript, loadFakeSttScript } from './fake.ts';
import { createLocalStt } from './local.ts';
import { downloadedBytes, findUv, hasNvidiaDriver, isInstalled, isModelCached, SIDECAR_DIR, setupCommand, sidecarPython } from './probe.ts';
import type { SttProvider } from './provider.ts';
import { FILLERS_FILE, loadFillers, loadSttSettings, resetSttSettings, saveSttSettings, STT_DEFAULTS_FILE, sttDefaults } from './settings.ts';
import { processLauncher, type SidecarLauncher } from './sidecar.ts';

export interface SttRuntimeOptions {
  /** STT_PROVIDER=fake selects the fake provider; STT_FAKE_SCRIPT names its YAML script. */
  env: AppEnv;
  homeDir: string;
  personalFile: string;
  defaultsFile?: string;
  fillersFile?: string;
  sidecarDir?: string;
  launcher?: SidecarLauncher;
  fakeScript?: FakeSttScript;
  /** Tests inject a provider directly. */
  provider?: SttProvider;
}

export interface SttRuntime {
  readonly testMode: boolean;
  view(): Promise<SttView>;
  save(patch: SttSettingsPatch): Promise<SttView>;
  restart(): Promise<SttView>;
  download(): Promise<SttView>;
  /** Model, device and start at launch back to the defaults; keep-audio stays (025). */
  restoreDefaults(): Promise<SttView>;
  /** Start the engine at app launch when the setting says so. */
  startIfWanted(): Promise<void>;
  transcribe(audio: Uint8Array): Promise<Transcript>;
  keepAudio(): Promise<boolean>;
  fillers(): readonly string[];
  close(): Promise<void>;
}

function sidecarLauncher(sidecarDir: string, env: AppEnv): SidecarLauncher {
  return processLauncher({
    command: ({ model, device }) => ({
      argv: [sidecarPython(sidecarDir), '-m', 'stt_sidecar', '--model', model, '--device', device],
      cwd: join(sidecarDir, 'src'),
      env: { ...env, PYTHONUNBUFFERED: '1' },
    }),
  });
}

async function chooseProvider(options: SttRuntimeOptions, settings: () => Promise<SttSettings>): Promise<SttProvider> {
  if (options.provider) return options.provider;
  if (options.env.STT_PROVIDER === 'fake') {
    return createFakeStt(options.fakeScript ?? (options.env.STT_FAKE_SCRIPT ? await loadFakeSttScript(options.env.STT_FAKE_SCRIPT) : undefined));
  }
  const dir = options.sidecarDir ?? SIDECAR_DIR;
  const probe = {
    installed: () => isInstalled(dir),
    cached: (model: string) => isModelCached(model, options.env, options.homeDir),
    downloadedBytes: (model: string) => downloadedBytes(model, options.env, options.homeDir),
    command: async () => setupCommand(dir, { uv: (await findUv(options.env, options.homeDir)) !== undefined, nvidia: await hasNvidiaDriver() }),
  };
  return createLocalStt({ settings, launcher: options.launcher ?? sidecarLauncher(dir, options.env), probe });
}

/** Speech to text for the app: settings files, the provider, the filler list (spec FR-001, FR-024). */
export async function createSttRuntime(options: SttRuntimeOptions): Promise<SttRuntime> {
  const files = { defaultsFile: options.defaultsFile ?? STT_DEFAULTS_FILE, personalFile: options.personalFile };
  const fillers = await loadFillers(options.fillersFile ?? FILLERS_FILE);
  const settings = async () => (await loadSttSettings(files)).settings;
  const provider = await chooseProvider(options, settings);
  const testMode = provider.id === 'fake';

  async function view(status?: SttView['status']): Promise<SttView> {
    const loaded = await loadSttSettings(files);
    return {
      testMode,
      status: status ?? (await provider.status()),
      settings: loaded.settings,
      models: [...STT_MODELS],
      personalFile: files.personalFile,
      configErrors: [...loaded.errors, ...fillers.errors],
      fillers: [...fillers.fillers],
      defaults: await sttDefaults(files),
    };
  }

  /** Write, then stop a running engine when the model or the device changed (it relaunches on next use). */
  async function change(write: () => Promise<void>): Promise<SttView> {
    const before = await settings();
    await write();
    const next = await settings();
    if (before.model !== next.model || before.device !== next.device) await provider.stop();
    return view();
  }

  return {
    testMode,
    view: () => view(),
    save: (patch) => change(() => saveSttSettings(files.personalFile, patch)),
    restoreDefaults: () => change(() => resetSttSettings(files.personalFile)),
    restart: async () => view(await provider.restart()),
    download: async () => view(await provider.download()),
    startIfWanted: async () => void ((await settings()).startAtLaunch && (await provider.start())),
    transcribe: (audio) => provider.transcribe(audio),
    keepAudio: async () => (await settings()).keepAudio,
    fillers: () => fillers.fillers,
    close: () => provider.stop(),
  };
}
