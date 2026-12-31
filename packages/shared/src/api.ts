import { z } from 'zod';

/** GET /api/health */
export const HealthSchema = z.object({
  status: z.literal('ok'),
  version: z.string(),
});
export type Health = z.infer<typeof HealthSchema>;

/** A problem in a config file, naming the file and the field (constitution IV). */
export const ConfigErrorSchema = z.object({
  file: z.string(),
  field: z.string(),
  message: z.string(),
});
export type ConfigError = z.infer<typeof ConfigErrorSchema>;

/** GET/PUT /api/settings/library response. See specs/001-app-shell/data-model.md. */
export const LibrarySettingSchema = z.object({
  path: z.string(),
  resolvedPath: z.string(),
  exists: z.boolean(),
  isDefault: z.boolean(),
  configFile: z.string(),
  configError: ConfigErrorSchema.optional(),
});
export type LibrarySetting = z.infer<typeof LibrarySettingSchema>;

/** PUT /api/settings/library body. */
export const UpdateLibraryRequestSchema = z.object({
  path: z.string(),
});
export type UpdateLibraryRequest = z.infer<typeof UpdateLibraryRequestSchema>;

export const ApiErrorCodes = [
  'invalid_request',
  'not_found',
  'required',
  'not_absolute',
  'not_a_directory',
  'not_writable',
  'cannot_create',
  'config_invalid',
  'download_running',
  'forbidden_host',
  'internal_error',
  'validation_failed',
  'read_only',
  'no_library',
  'write_failed',
  'too_large',
  'session_busy',
  'session_ended',
  'session_paused',
  'session_active',
  'nothing_to_grade',
  'no_rubric',
  'report_exists',
  'ai_failed',
  'busy',
  'not_pending',
  'no_role',
  'no_change',
  'changed_since',
  'already_undone',
  'plan_rejected',
  'done_by_session',
  'overtaken',
  'stale',
  'invalid_proposal',
  'coach_busy',
  'nothing_to_retry',
  'invalid_file',
  'stt_failed',
  'tts_failed',
  'no_brief',
  'not_design',
  'not_coding',
  'run_busy',
  'language_unavailable',
  'no_runtime',
  'no_more_hints',
  'nudge_refused',
  'round_running',
  'loop_finished',
  'hint_refused',
  'note_refused',
  'not_interview',
  'not_runnable',
  'submit_first',
  'no_reference',
] as const;
export type ApiErrorCode = (typeof ApiErrorCodes)[number];

/** One invalid field of a submitted form, for errors shown next to the field. */
export const FieldErrorSchema = z.object({ field: z.string(), message: z.string() });
export type FieldError = z.infer<typeof FieldErrorSchema>;

/** Every non-2xx API response. `message` is plain language, shown to the user as is. */
export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.enum(ApiErrorCodes),
    message: z.string(),
    field: z.string().optional(),
    fields: z.array(FieldErrorSchema).optional(),
  }),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;
