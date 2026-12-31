import { z } from 'zod';
import { ConfigErrorSchema } from './api.ts';
import { MAX_SPEAK_CHARS } from './speech.ts';

/** Text to speech: settings, voices, status, speak requests, saved audio (specs/017-spoken-voice/data-model.md). */

/** A Piper voice id: a plain file name, so it can never point outside the voices folder. */
export const VoiceIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/, 'Use a voice file name such as en_US-ryan-medium.')
  .refine((v) => !v.includes('..'), 'Use a voice file name such as en_US-ryan-medium.');
export const RoleVoiceSettingSchema = z.union([z.literal('auto'), VoiceIdSchema]);
export type RoleVoiceSetting = z.infer<typeof RoleVoiceSettingSchema>;

export const TTS_SPEED_MIN = 0.7;
export const TTS_SPEED_MAX = 1.3;
export const TtsSpeedSchema = z
  .number()
  .min(TTS_SPEED_MIN, `Use a speed from ${TTS_SPEED_MIN} to ${TTS_SPEED_MAX}.`)
  .max(TTS_SPEED_MAX, `Use a speed from ${TTS_SPEED_MIN} to ${TTS_SPEED_MAX}.`)
  .refine((n) => Math.abs(n * 10 - Math.round(n * 10)) < 1e-6, 'Use steps of 0.1.');

export const TtsSettingsSchema = z.object({
  interviewerVoice: RoleVoiceSettingSchema,
  coachVoice: RoleVoiceSettingSchema,
  speed: TtsSpeedSchema,
  voicesDir: z.string().trim().min(1),
  startAtLaunch: z.boolean(),
});
export type TtsSettings = z.infer<typeof TtsSettingsSchema>;
export const TtsSettingsPatchSchema = TtsSettingsSchema.partial();
export type TtsSettingsPatch = z.infer<typeof TtsSettingsPatchSchema>;

export const DEFAULT_TTS_SETTINGS: TtsSettings = { interviewerVoice: 'auto', coachVoice: 'auto', speed: 1, voicesDir: '~/.local/share/piper-voices', startAtLaunch: false };

/** The English voices Settings can download, one at a time, when you pick one (D-262, D-438). */
export const OFFERED_VOICES = [
  { id: 'en_US-lessac-medium', label: 'Lessac (US English, medium)', sizeMb: 63, default: true },
  { id: 'en_US-ryan-medium', label: 'Ryan (US English, medium)', sizeMb: 63, default: false },
  { id: 'en_US-amy-medium', label: 'Amy (US English, medium)', sizeMb: 63, default: false },
] as const;
export const DEFAULT_VOICE = OFFERED_VOICES[0].id;
export const OfferedVoiceIdSchema = z.enum(OFFERED_VOICES.map((v) => v.id) as [string, ...string[]]);

export const InstalledVoiceSchema = z.object({ id: z.string(), language: z.string(), label: z.string(), english: z.boolean() });
export type InstalledVoice = z.infer<typeof InstalledVoiceSchema>;

export const SPEECH_ROLES = ['interviewer', 'coach'] as const;
export const SpeechRoleSchema = z.enum(SPEECH_ROLES);
export type SpeechRole = z.infer<typeof SpeechRoleSchema>;

export const TTS_STATES = ['not_installed', 'no_voice', 'downloading', 'stopped', 'starting', 'ready', 'failed'] as const;
export const TtsStateSchema = z.enum(TTS_STATES);
export type TtsState = z.infer<typeof TtsStateSchema>;
/** States in which the engine can speak (a failed sidecar restarts on next use). */
export const TTS_ENGINE_STATES: readonly TtsState[] = ['stopped', 'starting', 'ready', 'failed'];

export const RoleVoiceSchema = z.object({ voice: z.string().nullable(), problem: z.string().nullable() });
export type RoleVoice = z.infer<typeof RoleVoiceSchema>;

export const TtsStatusSchema = z.object({
  state: TtsStateSchema,
  message: z.string(),
  command: z.string().optional(),
  /** A running voice download; `roles` get the voice when it arrives (025, D-433). */
  download: z.object({ voice: z.string(), receivedMb: z.number().min(0), totalMb: z.number().min(0), roles: z.array(SpeechRoleSchema) }).optional(),
  roles: z.object({ interviewer: RoleVoiceSchema, coach: RoleVoiceSchema }),
  available: z.boolean(),
});
export type TtsStatus = z.infer<typeof TtsStatusSchema>;

export const TtsViewSchema = z.object({
  testMode: z.boolean(),
  status: TtsStatusSchema,
  settings: TtsSettingsSchema,
  /** The values Restore defaults returns to: config/tts.yaml over the built-in defaults (025). */
  defaults: TtsSettingsSchema,
  /** Installed English voices only (025, D-409). */
  voices: z.array(InstalledVoiceSchema),
  offered: z.array(z.object({ id: z.string(), label: z.string(), sizeMb: z.number(), default: z.boolean(), installed: z.boolean() })),
  personalFile: z.string(),
  configErrors: z.array(ConfigErrorSchema),
});
export type TtsView = z.infer<typeof TtsViewSchema>;

export const SpeakRequestSchema = z.object({ text: z.string().trim().min(1, 'Nothing to say.').max(MAX_SPEAK_CHARS, `Speak at most ${MAX_SPEAK_CHARS} characters at a time.`), role: SpeechRoleSchema });
export type SpeakRequest = z.infer<typeof SpeakRequestSchema>;

export const DownloadVoiceRequestSchema = z.object({ voice: OfferedVoiceIdSchema });

/** Saved answer recordings across the library (GET /api/audio). */
/** `running`: sessions still running whose audio Delete all keeps. */
export const SavedAudioSchema = z.object({ recordings: z.number().int().min(0), sessions: z.number().int().min(0), bytes: z.number().int().min(0), running: z.number().int().min(0).default(0) });
export type SavedAudio = z.infer<typeof SavedAudioSchema>;
export const AudioDeletedSchema = z.object({ deleted: z.number().int().min(0), sessions: z.number().int().min(0), skipped: z.number().int().min(0) });
export type AudioDeleted = z.infer<typeof AudioDeletedSchema>;
