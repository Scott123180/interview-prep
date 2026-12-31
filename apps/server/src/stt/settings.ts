import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type ConfigError, DEFAULT_FILLERS, DEFAULT_STT_SETTINGS, FillersFileSchema, SttDeviceSchema, SttModelSchema, type SttSettings } from '@interview-prep/shared';
import { z } from 'zod';
import { readYamlMap, type SettingsFiles, SettingsFileError, yamlSettings } from '../config/yamlSettings.ts';

/** Speech settings: repo defaults, then the personal file key by key (D-247). */

export const STT_DEFAULTS_FILE = fileURLToPath(new URL('../../../../config/stt.yaml', import.meta.url));
export const FILLERS_FILE = fileURLToPath(new URL('../../../../config/fillers.yaml', import.meta.url));

const HEADER = ' Interview Prep speech-to-text settings. Edited by Settings; safe to edit by hand.\n Overrides config/stt.yaml in the app folder, key by key.';

const files = yamlSettings<SttSettings>({
  header: HEADER,
  defaults: DEFAULT_STT_SETTINGS,
  keys: {
    model: { file: 'model', schema: SttModelSchema },
    device: { file: 'device', schema: SttDeviceSchema },
    startAtLaunch: { file: 'start_at_launch', schema: z.boolean() },
    keepAudio: { file: 'keep_audio', schema: z.boolean() },
  },
});

export type SttSettingsFiles = SettingsFiles;
/** A save the app refuses because the personal file cannot be read safely. */
export { SettingsFileError as SttSettingsError };

export const personalSttFile = (configFile: string) => join(dirname(configFile), 'stt.yaml');

export const loadSttSettings = (paths: SttSettingsFiles) => files.load(paths);

/** Write the given settings (a patch: other keys stay as they are, D-267). */
export const saveSttSettings = (file: string, settings: Partial<SttSettings>) => files.save(file, settings);

/** The keys Restore defaults resets; keep-audio is a privacy choice and stays (025, D-434). */
export const RESTORABLE_STT_KEYS = ['model', 'device', 'startAtLaunch'] as const satisfies ReadonlyArray<keyof SttSettings>;
export const sttDefaults = (paths: SttSettingsFiles) => files.defaults(paths);
export const resetSttSettings = (file: string) => files.reset(file, RESTORABLE_STT_KEYS);

export async function loadFillers(file: string): Promise<{ fillers: readonly string[]; errors: ConfigError[] }> {
  const errors: ConfigError[] = [];
  const raw = await readYamlMap(file, errors);
  if (errors.length > 0) return { fillers: DEFAULT_FILLERS, errors };
  const parsed = FillersFileSchema.safeParse(raw);
  if (parsed.success) return { fillers: parsed.data.fillers, errors };
  const issue = parsed.error.issues[0]!;
  return { fillers: DEFAULT_FILLERS, errors: [{ file, field: issue.path.join('.') || '(file)', message: issue.message }] };
}
