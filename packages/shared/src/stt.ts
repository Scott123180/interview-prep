import { z } from 'zod';
import { ConfigErrorSchema } from './api.ts';
import { DeliveryMetricsSchema } from './delivery.ts';

/** Speech to text: settings, status, transcripts (specs/016-voice-answers/data-model.md). */

export const STT_MODEL_IDS = ['tiny', 'base', 'small', 'medium', 'large-v3'] as const;
export const SttModelSchema = z.enum(STT_MODEL_IDS);
export type SttModel = z.infer<typeof SttModelSchema>;

export const STT_MODELS = [
  { id: 'tiny', label: 'Tiny', sizeMb: 75 },
  { id: 'base', label: 'Base', sizeMb: 145 },
  { id: 'small', label: 'Small', sizeMb: 480 },
  { id: 'medium', label: 'Medium', sizeMb: 1500 },
  { id: 'large-v3', label: 'Large v3', sizeMb: 3000 },
] as const satisfies ReadonlyArray<{ id: SttModel; label: string; sizeMb: number }>;

export const STT_DEVICES = ['auto', 'cuda', 'cpu'] as const;
export const SttDeviceSchema = z.enum(STT_DEVICES);
export type SttDevice = z.infer<typeof SttDeviceSchema>;

export const SttSettingsSchema = z.object({
  model: SttModelSchema,
  device: SttDeviceSchema,
  startAtLaunch: z.boolean(),
  keepAudio: z.boolean(),
});
export type SttSettings = z.infer<typeof SttSettingsSchema>;
/** PUT /api/settings/stt: only the given keys change (017, D-267). */
export const SttSettingsPatchSchema = SttSettingsSchema.partial();
export type SttSettingsPatch = z.infer<typeof SttSettingsPatchSchema>;

export const DEFAULT_STT_SETTINGS: SttSettings = { model: 'small', device: 'auto', startAtLaunch: false, keepAudio: false };

export const STT_STATES = ['not_installed', 'download_needed', 'downloading', 'stopped', 'starting', 'loading', 'ready', 'failed'] as const;
export const SttStateSchema = z.enum(STT_STATES);
export type SttState = z.infer<typeof SttStateSchema>;

/** States in which a voice answer can be recorded (a failed sidecar restarts on next use). */
export const STT_AVAILABLE_STATES: readonly SttState[] = ['stopped', 'starting', 'loading', 'ready', 'failed'];

export const SttStatusSchema = z.object({
  state: SttStateSchema,
  message: z.string(),
  model: z.string(),
  device: z.enum(['cuda', 'cpu']).nullable(),
  command: z.string().optional(),
  downloadMb: z.number().optional(),
  /** While the model downloads: MB arrived in the model cache and the model's listed size (025). */
  download: z.object({ receivedMb: z.number().min(0), totalMb: z.number().min(0) }).optional(),
  available: z.boolean(),
});
export type SttStatus = z.infer<typeof SttStatusSchema>;

export const SttViewSchema = z.object({
  testMode: z.boolean(),
  status: SttStatusSchema,
  settings: SttSettingsSchema,
  models: z.array(z.object({ id: SttModelSchema, label: z.string(), sizeMb: z.number() })),
  personalFile: z.string(),
  configErrors: z.array(ConfigErrorSchema),
  fillers: z.array(z.string()),
  /** The values Restore defaults returns to: config/stt.yaml over the built-in defaults (025). */
  defaults: SttSettingsSchema,
});
export type SttView = z.infer<typeof SttViewSchema>;

const Seconds = z.number().min(0);
export const TranscriptSchema = z.object({
  text: z.string(),
  durationSec: Seconds,
  segments: z.array(z.object({ start: Seconds, end: Seconds, text: z.string() })),
  words: z.array(z.object({ start: Seconds, end: Seconds, word: z.string() })),
  model: z.string(),
  device: z.enum(['cuda', 'cpu', 'fake']),
  elapsedMs: z.number().int().min(0),
});
export type Transcript = z.infer<typeof TranscriptSchema>;

/** POST /api/sessions/:id/recordings: the held recording's transcript and its metrics. */
export const RecordingViewSchema = z.object({ id: z.string().min(1), transcript: TranscriptSchema, delivery: DeliveryMetricsSchema });
export type RecordingView = z.infer<typeof RecordingViewSchema>;

/** Largest recording accepted (about 10 minutes of browser Opus with room to spare). */
export const MAX_RECORDING_BYTES = 25 * 1024 * 1024;
