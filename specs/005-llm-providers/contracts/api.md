# API: AI settings

All under `/api`, JSON, loopback only (001's host guard). Errors use `ApiError`.

## GET /settings/ai

200 `AiSettingsView`. The first call checks both CLIs (no model call); later calls reuse the
cached statuses.

Row status (`view.ts`, pure):
1. test mode → `ready` ("ready (fake provider)").
2. provider status `problem` set → that kind with the provider's message.
3. antigravity and `models` listed and `${model}-${effort}` absent → `model_not_offered`
   ("<model> at effort <effort> isn't offered by your Antigravity CLI. Choose another model or
   effort.").
4. otherwise `ready`.

## POST /settings/ai/refresh

200 `AiSettingsView` after re-checking both CLIs.

## PUT /settings/ai/jobs/:job

Body `UpdateJobRequest = { provider, model, effort }`.

- 404 `not_found` for an unknown job.
- 400 `invalid_request` for a body that does not parse.
- 422 `validation_failed` with `fields` for: Gemini for research (`provider`), an effort the
  provider does not support (`effort`), a model that does not match the pattern (`model`).
- 409 `config_invalid` when the personal file is not valid YAML ("Fix or delete <file> first.").
- 200 `AiSettingsView` after writing `jobs.<job>` in the personal file.

## POST /settings/ai/jobs/:job/test

Runs one one-shot call: system = rendered `prompts/system/test.md`, prompt "Connection check.",
schema `{ reply: string }`, the job's setting, 60 s limit. 404 for an unknown job.
200 `AiTestResult` (also when the call failed: `ok: false`, `failure`, `message`).
