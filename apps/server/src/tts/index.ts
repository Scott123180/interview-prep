// Public interface of text to speech (feature 017). Other server code imports from here only;
// feature code never names a concrete provider (constitution V).
export { isTtsFailure, TtsFailure, type TtsFailureKind } from './failures.ts';
export type { TtsProvider } from './provider.ts';
export { personalTtsFile } from './settings.ts';
export { SettingsFileError as TtsSettingsError } from '../config/yamlSettings.ts';
export { createTtsRuntime, DownloadRunningError, type FakeTtsScript, type TtsRuntime, type TtsRuntimeOptions } from './runtime.ts';
export { createFakeTts } from './fake.ts';
export { silentWav } from './wav.ts';
