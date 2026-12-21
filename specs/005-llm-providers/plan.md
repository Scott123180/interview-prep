# Implementation Plan: AI providers per job

**Branch**: `005-llm-providers` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Add the app's AI layer and the Settings "AI, per job" box. A new server module `ai/` defines the
`LlmProvider` interface (one-shot structured `complete` plus streaming `openConversation`), three
providers (`ClaudeCliProvider` running `claude -p`, `AntigravityCliProvider` running `agy` locked
down as in open-language, `FakeProvider` for tests and `AI_PROVIDER=fake`), typed `AiFailure`s,
per-job settings (repository `config/ai.yaml` defaults overridden by a personal `ai.yaml` next to
the app config, D-063), a prompt loader for `prompts/`, cached CLI status checks that spend no
model call, and `createAi()` whose `forJob(job)` is the only thing later features use. Command
lines are built by pure functions; processes start through a small spawn seam, so every adapter
test runs against fake processes and recorded NDJSON fixtures. Four API routes feed the Settings
table: view, refresh status, save a job, test a job.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+ (25 on the dev machine), ESM

**Primary Dependencies**: existing only (Hono 5, zod 4 incl. `z.toJSONSchema`, yaml 2,
gray-matter through 002's `parseFrontMatter`, React 19). `node:child_process` and
`node:readline` for the real spawner. No new packages.

**Storage**: `config/ai.yaml` (repo, read only), `<config dir>/ai.yaml` (personal, written
atomically with comments kept), `prompts/**/*.md` (repo, read only). Status cache in memory.

**Testing**: Vitest. Shared schemas; server units for command builders (argv and stdin, forbidden
flags, isolation), event parsers against recorded fixtures (`apps/server/src/ai/fixtures/`),
failure classification, the process runner (fake processes plus real `node -e` child processes for
timeouts and kill, never `claude` or `agy`), providers over fake spawners, settings load/merge/save,
prompt loader, status service, routes via `app.request`. Web: `AiSection` with stubbed `fetch`.
One headless Playwright journey (`e2e/ai-settings.spec.ts`) with `AI_PROVIDER=fake`; the a11y spec
already covers `/settings`.

**Target Platform**: local machine, server on 127.0.0.1, Linux and macOS (CLIs on PATH)

**Project Type**: web application (npm workspaces)

**Performance Goals**: Settings view in under 2 s with both CLIs installed (status checks run in
parallel, 10 s cap each, cached afterwards)

**Constraints**: no test spawns `claude` or `agy`; prompt never in argv; no credentials stored;
no fallback; time limits per D-066; 360 px; suite well under 300 s

**Scale/Scope**: 4 API routes, 1 Settings box, about 150 new tests

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-063–D-067), plan, tasks before code; deviations logged | Pass |
| II. TDD, targeted, fast | tests first per task; no real CLI or network in tests; recorded fixtures; one E2E journey | Pass |
| III. Headless E2E | one journey against the fake provider and a temp config | Pass |
| IV. Files are truth | settings in YAML, prompts in Markdown with validated front matter; errors name file and field | Pass |
| V. AI behind interfaces | `forJob()` only; `--model`/`--effort`/`--json-schema`/stream-json; tools off except research web tools; no credentials; no fallback; what leaves the machine stated; both CLIs get `--model` and `--effort` (D-064) | Pass |
| VI. Suggestions | n/a (no inference shown) | Pass (n/a) |
| VII. Simple, accessible UI | one table, labelled selects, status region, disabled options explain why, 360 px scroll | Pass |
| VIII. Small, modular, typed | new `ai/` module with `index.ts`; routes and Settings use only it; functions ≤ 30 lines (exceptions below) | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/005-llm-providers/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md  contracts/provider.md  contracts/files.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
config/ai.yaml                       documented defaults (D-004), read only
prompts/system/test.md               the Test button's system prompt
packages/shared/src/
├── aiApi.ts                         AI_JOBS, labels, PROVIDERS, CLAUDE_MODELS, efforts,
│                                    DEFAULT_JOB_SETTINGS, JobSetting, FailureKind,
│                                    ProviderStatus, JobRow, AiSettingsView, AiTestResult,
│                                    UpdateJobRequest (zod)
├── api.ts                           ApiErrorCode unchanged (reuses existing codes)
└── index.ts                         re-export
apps/server/src/ai/
├── index.ts                         public: createAiRuntime, AiRuntime, JobAi, AiFailure, types
├── failures.ts                      AiFailure, kinds, user messages per provider
├── provider.ts                      LlmProvider, LlmConversation, request types
├── jsonSchema.ts                    zod → JSON schema; validate structured output
├── process/spawner.ts               CliProcess seam + real node spawner (scrubbed env)
├── process/run.ts                   runToEnd (one-shot, timeout, kill), LineReader (turns)
├── process/workspace.ts             fresh private temp folder per request/conversation
├── process/fakeProcess.ts           scripted CliProcess for tests (test-only helper)
├── claude/command.ts                argv builders, isolation flags
├── claude/events.ts                 parse result / deltas / failures from NDJSON
├── claude/provider.ts               ClaudeCliProvider
├── claude/status.ts                 --version + auth status --json
├── antigravity/command.ts           argv builders, deny settings, FORBIDDEN_FLAGS, stdin message
├── antigravity/prompt.ts            <instructions> block with text-only preamble
├── antigravity/events.ts            stream reader (init model check, tool steps, result)
├── antigravity/failures.ts          error result → failure kind
├── antigravity/models.ts            `agy models` / `agy usage` parsing, family+effort mapping
├── antigravity/provider.ts          AntigravityCliProvider
├── antigravity/status.ts            --version + usage + models
├── fake/provider.ts                 FakeProvider (scripts, failures, call log) + fake status
├── settings.ts                      load/merge/validate defaults + personal ai.yaml, saveJob
├── prompts.ts                       prompt loader (front matter, variables, render)
├── status.ts                        StatusService: cached per provider, refresh
├── runtime.ts                       createAiRuntime(env, paths): providers, forJob, view, test
├── view.ts                          AiSettingsView + per-row status (pure)
└── fixtures/                        recorded NDJSON from claude and agy (see research R5)
apps/server/src/routes/ai.ts         GET /settings/ai, POST /settings/ai/refresh,
                                     PUT /settings/ai/jobs/:job, POST /settings/ai/jobs/:job/test
apps/server/src/app.ts               AppDeps gains `ai: AiRuntime`; wires routes
apps/server/src/index.ts             builds the runtime from env (AI_PROVIDER)
apps/server/src/test-helpers.ts      fakeAiRuntime() for route tests
apps/web/src/settings/
├── aiApi.ts                         getAi, refreshAi, saveJob, testJob
├── aiRows.ts                        options per row, provider switch defaults, nearest effort
├── AiSection.tsx                    the box: CLI lines, table, Test all, leaves-the-machine line
├── AiJobRow.tsx                     one row
└── *.test.ts(x)
apps/web/src/settings/SettingsScreen.tsx   AiSection above LibrarySection
apps/web/src/styles/base.css         table scroll and status tokens
e2e/ai-settings.spec.ts              the journey
scripts/smoke-ai.ts                  opt-in live check (`npm run smoke:ai`), not in test:all
docs/architecture.md                 AI section updated (personal ai.yaml, agy effort, module)
```

**Structure Decision**: one server feature module `ai/` with a public `index.ts`. Routes and
`app.ts` import only that. Provider-specific code lives in `claude/` and `antigravity/`
subfolders; the process seam is shared. Later features receive `AiRuntime.forJob` through
`AppDeps`.

## Key design points

- **Interface** (contracts/provider.md): `LlmProvider.complete({model, effort, tools, system,
  prompt, schema, promptId, timeoutMs})` and `openConversation({model, effort, tools, system,
  promptId})` → `{ send(message): AsyncIterable<string>, close() }`. `forJob(job)` reads the
  job's setting at call time (so Settings changes apply to the next call) and fills
  model/effort/tools.
- **Pure command building** (R2, R3): argv arrays from functions; tests assert exact argv, that
  the prompt is not in it, isolation flags present, and no `agy` forbidden flag.
- **Spawn seam** (R4): `CliSpawner.spawn(argv, {cwd, env})` → `CliProcess { write, endInput,
  lines, exit, kill }`. Real spawner uses `child_process.spawn` with `shell: false`, stderr
  ignored, environment scrubbed. Fake processes replay fixtures.
- **Failures** (R6): one `AiFailure(kind, provider, detail)` class; message table per kind with
  the provider label; no retry, no fallback.
- **Status** (R7): no model call; cached; refresh on demand; fake in test mode.
- **Settings files** (R8): defaults must be complete; personal overrides merge field by field;
  invalid parts reported and ignored; personal file never overwritten when unreadable.

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| Personal `ai.yaml` beside the app config instead of writing `config/ai.yaml` (D-063) | Keeps personal choices out of git like D-010 | Writing the repo file dirties the working tree and is lost or conflicts on `git pull` |
| `AiSection` and the Antigravity stream reader may exceed 30 lines | A table component with its status handling, and a state machine over event kinds | Splitting further scatters one small state machine across files |
| Factories past 30 lines: `cliConversation` (process/conversation.ts, about 50), `createAiRuntime` (runtime.ts, about 55), `useAiSettings` (AiSection.tsx, about 55) | Each is a closure over shared state (the running process and turn flags; the providers, status cache and save queue; the pending saves and test results) whose inner functions are each under 30 lines | Splitting the closures into modules would pass that state around explicitly and spread one lifecycle over several files |
| `DEFAULT_JOB_SETTINGS` duplicated in code and `config/ai.yaml` | A broken or missing defaults file must still give each job a value; a test asserts both are equal | Failing startup on a bad repo file blocks Settings, where the error is reported |
