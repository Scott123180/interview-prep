import { z } from 'zod';
import { ConfigErrorSchema } from './api.ts';

/** AI jobs (specs/005-llm-providers/data-model.md), in Settings order. */
export const AI_JOBS = ['interviewer', 'coach', 'grader', 'planner', 'extraction', 'calibration', 'research'] as const;
export const AiJobSchema = z.enum(AI_JOBS);
export type AiJob = z.infer<typeof AiJobSchema>;

export const JOB_LABELS: Record<AiJob, string> = {
  interviewer: 'Interviewer',
  coach: 'Coach and plan',
  grader: 'Grader',
  planner: 'Planner',
  extraction: 'Import and extraction',
  calibration: 'Level calibration',
  research: 'Company research',
};

export const PROVIDER_IDS = ['claude', 'antigravity'] as const;
export const ProviderIdSchema = z.enum(PROVIDER_IDS);
export type ProviderId = z.infer<typeof ProviderIdSchema>;

export const PROVIDER_LABELS: Record<ProviderId, string> = { claude: 'Claude', antigravity: 'Gemini (agy)' };
export const CLI_LABELS: Record<ProviderId, string> = { claude: 'Claude Code CLI', antigravity: 'Antigravity CLI (Gemini)' };

export const EFFORTS = ['none', 'low', 'medium', 'high', 'xhigh', 'max'] as const;
export const EffortSchema = z.enum(EFFORTS);
export type Effort = z.infer<typeof EffortSchema>;
export const CLAUDE_EFFORTS: readonly Effort[] = ['low', 'medium', 'high', 'xhigh', 'max'];

export const ModelOptionSchema = z.object({ id: z.string(), label: z.string() });
export type ModelOption = z.infer<typeof ModelOptionSchema>;

export const CLAUDE_MODELS: readonly ModelOption[] = [
  { id: 'claude-opus-5-5', label: 'Opus 5.5' },
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5' },
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5' },
  { id: 'claude-fable-5-2', label: 'Fable 5.2' },
];

/** Jobs given web search and fetch tools (Claude only). */
export const WEB_TOOL_JOBS: readonly AiJob[] = ['research'];
/** Jobs that may not use Gemini in v1 (D-009), with the reason shown in Settings. */
export const CLAUDE_ONLY_REASON = 'Company research needs web access, which stays on Claude in v1.';
export const CLAUDE_ONLY_JOBS: readonly AiJob[] = ['research'];

/** A model id or family: starts with a letter or digit, so it can never be read as a flag. */
export const MODEL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/;

export const JobSettingSchema = z.object({
  provider: ProviderIdSchema,
  model: z.string().regex(MODEL_PATTERN, 'Use a model id of letters, digits, dots, colons and hyphens.'),
  effort: EffortSchema,
});
export type JobSetting = z.infer<typeof JobSettingSchema>;
export const UpdateJobRequestSchema = JobSettingSchema;

export const DEFAULT_JOB_SETTINGS: Record<AiJob, JobSetting> = {
  interviewer: { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' },
  coach: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
  grader: { provider: 'claude', model: 'claude-opus-5-5', effort: 'high' },
  planner: { provider: 'claude', model: 'claude-opus-5-5', effort: 'high' },
  extraction: { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' },
  calibration: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
  research: { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
};

/** Rules that span fields: Gemini is not offered for research, Claude has no `none` effort. */
export function jobSettingProblem(job: AiJob, setting: JobSetting): { field: keyof JobSetting; message: string } | null {
  if (setting.provider === 'antigravity' && CLAUDE_ONLY_JOBS.includes(job)) return { field: 'provider', message: CLAUDE_ONLY_REASON };
  if (setting.provider === 'claude' && !CLAUDE_EFFORTS.includes(setting.effort)) {
    return { field: 'effort', message: `Claude efforts are ${CLAUDE_EFFORTS.join(', ')}.` };
  }
  return null;
}

export const FAILURE_KINDS = ['not_installed', 'not_signed_in', 'usage_limit', 'model_not_offered', 'timeout', 'invalid_output', 'crashed'] as const;
export const FailureKindSchema = z.enum(FAILURE_KINDS);
export type FailureKind = z.infer<typeof FailureKindSchema>;

/** A Gemini model family from `agy models`, with the efforts it is listed at. */
export const GeminiModelSchema = z.object({ id: z.string(), label: z.string(), efforts: z.array(EffortSchema) });
export type GeminiModel = z.infer<typeof GeminiModelSchema>;

export const ProviderStatusSchema = z.object({
  provider: ProviderIdSchema,
  installed: z.boolean(),
  version: z.string().nullable(),
  signedIn: z.boolean(),
  problem: z.enum(['not_installed', 'not_signed_in', 'usage_limit']).nullable(),
  message: z.string(),
  models: z.array(GeminiModelSchema).nullable(),
  checkedAt: z.string(),
});
export type ProviderStatus = z.infer<typeof ProviderStatusSchema>;

export const JobStatusSchema = z.object({ state: z.union([z.literal('ready'), FailureKindSchema]), message: z.string() });
export type JobStatus = z.infer<typeof JobStatusSchema>;

export const JobRowSchema = z.object({
  job: AiJobSchema,
  label: z.string(),
  setting: JobSettingSchema,
  /** The setting from the repo defaults, which Restore defaults returns to (025). */
  defaultSetting: JobSettingSchema,
  webTools: z.boolean(),
  status: JobStatusSchema,
});
export type JobRow = z.infer<typeof JobRowSchema>;

/** GET /api/settings/ai (specs/005-llm-providers/contracts/api.md). */
export const AiSettingsViewSchema = z.object({
  testMode: z.boolean(),
  providers: z.array(ProviderStatusSchema),
  jobs: z.array(JobRowSchema),
  claudeModels: z.array(ModelOptionSchema),
  personalFile: z.string(),
  defaultsFile: z.string(),
  configErrors: z.array(ConfigErrorSchema),
});
export type AiSettingsView = z.infer<typeof AiSettingsViewSchema>;

/** POST /api/settings/ai/jobs/:job/test */
export const AiTestResultSchema = z.object({
  job: AiJobSchema,
  ok: z.boolean(),
  failure: FailureKindSchema.nullable(),
  message: z.string(),
  durationMs: z.number().nonnegative(),
});
export type AiTestResult = z.infer<typeof AiTestResultSchema>;
