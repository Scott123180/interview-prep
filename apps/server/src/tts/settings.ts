import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_TTS_SETTINGS, RoleVoiceSettingSchema, type TtsSettings, TtsSpeedSchema } from '@interview-prep/shared';
import { z } from 'zod';
import { type SettingsFiles, yamlSettings } from '../config/yamlSettings.ts';

/** Voice settings: repo defaults, then the personal file key by key (D-267). */

export const TTS_DEFAULTS_FILE = fileURLToPath(new URL('../../../../config/tts.yaml', import.meta.url));

const files = yamlSettings<TtsSettings>({
  header: ' Interview Prep voice settings. Edited by Settings › Voices; safe to edit by hand.\n Overrides config/tts.yaml in the app folder, key by key.',
  defaults: DEFAULT_TTS_SETTINGS,
  keys: {
    interviewerVoice: { file: 'interviewer_voice', schema: RoleVoiceSettingSchema },
    coachVoice: { file: 'coach_voice', schema: RoleVoiceSettingSchema },
    speed: { file: 'speed', schema: TtsSpeedSchema },
    voicesDir: { file: 'voices_dir', schema: z.string().trim().min(1) },
    startAtLaunch: { file: 'start_at_launch', schema: z.boolean() },
  },
});

export const personalTtsFile = (configFile: string) => join(dirname(configFile), 'tts.yaml');
export const loadTtsSettings = (paths: SettingsFiles) => files.load(paths);
export const saveTtsSettings = (file: string, patch: Partial<TtsSettings>) => files.save(file, patch);

/** The keys Restore defaults resets; the voices folder (and the voices in it) stays (025, D-434). */
export const RESTORABLE_TTS_KEYS = ['interviewerVoice', 'coachVoice', 'speed', 'startAtLaunch'] as const satisfies ReadonlyArray<keyof TtsSettings>;
export const ttsDefaults = (paths: SettingsFiles) => files.defaults(paths);
export const resetTtsSettings = (file: string) => files.reset(file, RESTORABLE_TTS_KEYS);

/** `~` and `~/…` point into the home folder. */
export function expandHome(path: string, homeDir: string): string {
  return path === '~' || path.startsWith('~/') ? resolve(join(homeDir, path.slice(1))) : resolve(path);
}
