# Data model: AI providers per job

Shared types live in `packages/shared/src/aiApi.ts` (zod schemas, inferred types). Server-only
types live in `apps/server/src/ai/`.

## Constants (shared)

- `AI_JOBS = ['interviewer', 'coach', 'grader', 'planner', 'extraction', 'research']`
- `JOB_LABELS`: Interviewer, Coach and plan, Grader, Planner, Import and extraction, Company research
- `PROVIDER_IDS = ['claude', 'antigravity']`; `PROVIDER_LABELS`: Claude, Gemini (agy);
  `CLI_LABELS`: Claude Code CLI, Antigravity CLI (Gemini)
- `CLAUDE_MODELS`: `{ id: 'claude-opus-5-5', label: 'Opus 5.5' }`, `claude-sonnet-5-5` Sonnet 5.5,
  `claude-haiku-5-5` Haiku 5.5, `claude-fable-5-2` Fable 5.2
- `EFFORTS = ['none', 'low', 'medium', 'high', 'xhigh', 'max']`; `CLAUDE_EFFORTS` = all but `none`
- `DEFAULT_JOB_SETTINGS`: every job `{ provider: 'claude', model: 'claude-opus-5-5' }`, effort
  interviewer low, coach medium, grader high, planner high, extraction low, research medium
- `WEB_TOOL_JOBS = ['research']`; `CLAUDE_ONLY_JOBS = ['research']` with reason
  "Company research needs web access, which stays on Claude in v1."
- `FAILURE_KINDS = ['not_installed', 'not_signed_in', 'usage_limit', 'model_not_offered',
  'timeout', 'invalid_output', 'crashed']`

## JobSetting

| Field | Type | Rules |
|-------|------|-------|
| provider | `ProviderId` | research must be `claude` |
| model | string | `^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$` |
| effort | `Effort` | claude: low…max; antigravity: any effort |

## GeminiModel (from `agy models`)

| Field | Type | Notes |
|-------|------|-------|
| id | string | family id, e.g. `gemini-4-hydrogen` |
| label | string | `Gemini Hydrogen` |
| efforts | `Effort[]` | in `EFFORTS` order, e.g. low, medium, high, xhigh |

The CLI entry for a setting is `${model}-${effort}`; the call passes `--model ${model} --effort ${effort}`.

## ProviderStatus

| Field | Type | Notes |
|-------|------|-------|
| provider | `ProviderId` | |
| installed | boolean | |
| version | string \| null | e.g. `2.1.353` |
| signedIn | boolean | |
| problem | `FailureKind` \| null | `not_installed`, `not_signed_in`, `usage_limit`, or null |
| message | string | plain line for Settings, e.g. "signed in · 2.1.353" or the fix |
| models | `GeminiModel[]` \| null | antigravity only; null when not listed (not installed or listing failed) |
| checkedAt | ISO string | |

## JobRow (view)

| Field | Type | Notes |
|-------|------|-------|
| job | `AiJob` | |
| label | string | |
| setting | `JobSetting` | effective (defaults + personal) |
| webTools | boolean | research |
| status | `{ state: 'ready' \| FailureKind, message: string }` | derived, see contracts/api.md |

## AiSettingsView (GET /api/settings/ai)

`{ testMode: boolean, providers: ProviderStatus[] (claude, antigravity), jobs: JobRow[] (six, in
AI_JOBS order), claudeModels: ModelOption[], personalFile: string, defaultsFile: string,
configErrors: ConfigError[] }`

## AiTestResult (POST …/test)

`{ job, ok: boolean, failure: FailureKind | null, message: string, durationMs: number }`

## AiFailure (server)

`class AiFailure extends Error { kind: FailureKind; provider: ProviderId | 'fake'; userMessage:
string; detail: string }`. `userMessage` comes from a table keyed by kind with the provider's CLI
label; `detail` is technical (for logs, never prompt text).

## PromptFile (server)

| Field | Type | Rules |
|-------|------|-------|
| id | string | path under `prompts/` without `.md` |
| job | `AiJob` \| `'system'` | required |
| description | string | required, non-empty |
| variables | string[] | identifiers `^[a-z][a-zA-Z0-9_]*$`; default [] |
| body | string | `{{name}}` placeholders must be declared |

## Personal ai.yaml state

Missing → defaults. Invalid YAML → defaults for all jobs + one ConfigError (`field: '(file)'`),
saving refused. Valid with bad fields → those fields ignored, ConfigError per field.
