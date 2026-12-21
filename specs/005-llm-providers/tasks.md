---
description: "Task list for 005-llm-providers"
---

# Tasks: AI providers per job

**Input**: Design documents from `specs/005-llm-providers/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md,
contracts/provider.md, contracts/files.md, contracts/ui.md

**Tests**: Required (constitution II, TDD). In every phase the test tasks come first and must
fail before the implementation task that follows them. Run only affected tests while working
(`npm run test:related -- <files>`, or the single Playwright spec). E2E specs are headless. No
test starts `claude` or `agy`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1–US4 from spec.md

---

## Phase 1: Setup

- [X] T001 Create `config/ai.yaml` (contracts/files.md) and `prompts/system/test.md` (research R9); create the module skeleton apps/server/src/ai/index.ts; add `"smoke:ai": "tsx scripts/smoke-ai.ts"` to package.json
- [X] T002 [P] Keep the recorded fixtures in apps/server/src/ai/fixtures/ (research R5) and add apps/server/src/ai/fixtures/index.ts with `fixtureLines(name)` (reads a fixture as lines)

---

## Phase 2: Foundational (shared types, failures, process seam, settings, prompts)

- [X] T003 [P] Tests in packages/shared/src/aiApi.test.ts: AI_JOBS order and JOB_LABELS (data-model.md Constants); DEFAULT_JOB_SETTINGS values (D-004); JobSetting rejects a model not matching the pattern (data-model.md JobSetting.model), Gemini for research (JobSetting.provider), `none` effort for claude (JobSetting.effort); ProviderStatus, JobRow, AiSettingsView, AiTestResult, UpdateJobRequest parse valid samples (data-model.md ProviderStatus.provider/.installed/.version/.signedIn/.problem/.message/.models/.checkedAt, GeminiModel.id/.label/.efforts, JobRow.job/.label/.setting/.webTools/.status, AiTestResult.job/.ok/.failure/.message/.durationMs)
- [X] T004 Implement packages/shared/src/aiApi.ts (data-model.md Constants; JobSetting.provider/.model/.effort; GeminiModel.id/.label/.efforts; ProviderStatus.provider/.installed/.version/.signedIn/.problem/.message/.models/.checkedAt; JobRow.job/.label/.setting/.webTools/.status; AiSettingsView; AiTestResult.job/.ok/.failure/.message/.durationMs) and export from packages/shared/src/index.ts
- [X] T005 [P] Tests in apps/server/src/ai/failures.test.ts: every FailureKind has a message naming the provider's CLI and a next step, for claude and antigravity (data-model.md AiFailure); `isAiFailure`; detail is kept off the user message
- [X] T006 Implement apps/server/src/ai/failures.ts and apps/server/src/ai/provider.ts (contracts/provider.md types)
- [X] T007 [P] Tests in apps/server/src/ai/process/run.test.ts with a scripted fake process: `runToEnd` writes stdin then closes it, collects lines, kills at the deadline and reports `timedOut`; `LineReader.until` returns lines up to the matching one, keeps the rest for the next turn, times out with a kill; and in apps/server/src/ai/process/spawner.test.ts with real `process.execPath -e` children (never claude or agy): echoes stdin lines, reports exit codes, reports `notFound` for a missing executable, `kill` ends a hanging child, the child gets a scrubbed environment (research R4)
- [X] T008 Implement apps/server/src/ai/process/spawner.ts, apps/server/src/ai/process/run.ts and apps/server/src/ai/process/fakeProcess.ts
- [X] T009 [P] Tests in apps/server/src/ai/process/workspace.test.ts: `withWorkspace` creates an empty 0700 folder, removes it after success and after a thrown error; `openWorkspace` returns a folder and a `remove()`
- [X] T010 Implement apps/server/src/ai/process/workspace.ts
- [X] T011 [P] Tests in apps/server/src/ai/jsonSchema.test.ts: zod → JSON schema object for `{ reply: string }`; `parseStructured(schema, value)` returns the value or throws `invalid_output`
- [X] T012 Implement apps/server/src/ai/jsonSchema.ts
- [X] T013 [P] Tests in apps/server/src/ai/settings.test.ts: repo config/ai.yaml equals DEFAULT_JOB_SETTINGS; missing personal file → defaults; personal fields override field by field; invalid YAML → defaults + one ConfigError `(file)`; Gemini for research, bad effort, bad model, unknown provider each → ConfigError naming `jobs.<job>.<field>` and the default kept (data-model.md JobSetting.provider/.model/.effort); `saveJob` writes a flow map, keeps comments and other jobs, refuses a file with invalid YAML (`config_invalid`), creates the file with a header when missing
- [X] T014 Implement apps/server/src/ai/settings.ts (research R8; data-model.md JobSetting.provider/.model/.effort rules applied per field; reuse `writeAppConfig` from apps/server/src/config/appConfig.ts)
- [X] T015 [P] Tests in apps/server/src/ai/prompts.test.ts: loads `prompts/system/test.md`; errors naming file and field for missing job, unknown job, empty description, bad variable name, a placeholder not declared (data-model.md PromptFile.job/.description/.variables/.body); `render` fills variables and rejects missing or extra ones; an id with `..` is rejected
- [X] T016 Implement apps/server/src/ai/prompts.ts (research R9; data-model.md PromptFile.id/.job/.description/.variables/.body)

**Checkpoint**: shared types, failures, process seam, settings and prompts exist.

---

## Phase 3: User Story 4 - AI jobs for later features (P1)

**Goal**: `forJob(job)` runs one-shot and conversation calls through Claude, Gemini or the fake.

**Independent Test**: provider tests with fake spawners replaying fixtures; runtime tests with the fake provider.

- [X] T017 [P] [US4] Tests in apps/server/src/ai/claude/command.test.ts: exact one-shot argv (isolation flags, model, effort, system prompt, `--output-format json`, compact `--json-schema`); research gets `--tools WebSearch,WebFetch`, others `--tools ""`; conversation argv has stream-json in/out, `--verbose`, `--include-partial-messages`; never `--bare`; the prompt text is not in argv; `userLine(text)` is the stream-json user message
- [X] T018 [US4] Implement apps/server/src/ai/claude/command.ts (research R2)
- [X] T019 [P] [US4] Tests in apps/server/src/ai/claude/events.test.ts against fixtures: `claude-schema-ok.json` → structured output; result text that is JSON when `structured_output` is missing; `claude-session-two-turns.ndjson` → deltas "hello there" then "second turn" per turn; `claude-auth-failed` → not_signed_in; `claude-rate-limit-rejected` → usage_limit; `claude-model-404` → model_not_offered; `claude-garbage` and no result → crashed; thinking deltas and unknown events ignored (research R6)
- [X] T020 [US4] Implement apps/server/src/ai/claude/events.ts
- [X] T021 [P] [US4] Tests in apps/server/src/ai/claude/provider.test.ts with a fake spawner: `complete` sends the prompt on stdin, runs in a workspace, validates with zod (mismatch → invalid_output), maps notFound → not_installed and deadline → timeout; `openConversation` spawns once, streams each turn's deltas, `close` kills and removes the workspace, a turn after the process died → crashed
- [X] T022 [US4] Implement apps/server/src/ai/claude/provider.ts
- [X] T023 [P] [US4] Tests in apps/server/src/ai/antigravity/command.test.ts: exact argv (`-p=`, `--model <family> --effort <level>`, stream-json in/out, `--sandbox`, `--disable-slash-commands`, `--settings` deny list with all seven categories, `--json-schema` for one-shot only); no FORBIDDEN_FLAGS member in any argv; prompt not in argv; `stdinMessage` shape; and in apps/server/src/ai/antigravity/prompt.test.ts: first message wraps preamble + system in `<instructions>`, later turns are the bare text
- [X] T024 [US4] Implement apps/server/src/ai/antigravity/command.ts and apps/server/src/ai/antigravity/prompt.ts (research R3)
- [X] T025 [P] [US4] Tests in apps/server/src/ai/antigravity/events.test.ts against fixtures: `agy-schema-ok` → structured output; `agy-session-two-turns` → per-turn text with trailing newlines held back, init required only once and may name the family id or the `<family>-<effort>` entry; another model in init → invalid_output; `agy-tool-denied` → invalid_output; `agy-not-signed-in` → not_signed_in; `agy-unknown-model` and `agy-effort-not-offered` → model_not_offered; `agy-family-init-no-result` (init names the family) → crashed (no result); `agy-usage-limit` → usage_limit; `agy-unreachable` and `agy-provider-error` → crashed with the first error line; no result → crashed
- [X] T026 [US4] Implement apps/server/src/ai/antigravity/events.ts and apps/server/src/ai/antigravity/failures.ts
- [X] T027 [P] [US4] Tests in apps/server/src/ai/antigravity/provider.test.ts with a fake spawner: one-shot runs in a fresh workspace removed afterwards (also on failure), stdin carries the instructions block, zod validation; conversation keeps one process and one workspace, removes it on close; timeout and not_installed mapping
- [X] T028 [US4] Implement apps/server/src/ai/antigravity/provider.ts
- [X] T029 [P] [US4] Tests in apps/server/src/ai/fake/provider.test.ts: scripted `complete` by promptId validated by the schema; `{ fail: kind }` throws that AiFailure; unknown promptId → crashed; conversation streams scripted replies in order; `calls` records requests; `loadFakeScript` reads a YAML file (research R10)
- [X] T030 [US4] Implement apps/server/src/ai/fake/provider.ts
- [X] T031 [P] [US4] Tests in apps/server/src/ai/runtime.test.ts: `forJob('grader').complete` uses the job's provider, model and effort from settings at call time (a save changes the next call); research passes webTools; test mode routes every job to the fake whatever the config; a failure is thrown as is (no other provider called)
- [X] T032 [US4] Implement apps/server/src/ai/runtime.ts (forJob part) and export the public interface from apps/server/src/ai/index.ts

**Checkpoint**: later features can call `forJob`.

---

## Phase 4: User Story 1 - See which AI runs each job and whether it is ready (P1) MVP screen

**Goal**: Settings shows CLI lines, six job rows with status, placeholders and the leaves-the-machine line.

**Independent Test**: open Settings with the fake runtime; defaults, statuses and the privacy line are shown.

- [X] T033 [P] [US1] Tests in apps/server/src/ai/claude/status.test.ts and apps/server/src/ai/antigravity/models.test.ts / status.test.ts with fake spawners: claude version parsed, `auth status` loggedIn true/false, not installed; `agy models` listing parsed into families and efforts (header and blank lines skipped, ids without effort ignored) (data-model.md GeminiModel.id/.label/.efforts); `agy usage` rows → signed in, a 0% row → usage_limit, failure → not signed in; listing failure → models null with message
- [X] T034 [US1] Implement (data-model.md GeminiModel.id/.label/.efforts, ProviderStatus.problem/.models) apps/server/src/ai/claude/status.ts, apps/server/src/ai/antigravity/models.ts, apps/server/src/ai/antigravity/status.ts (research R7)
- [X] T035 [P] [US1] Tests in apps/server/src/ai/status.test.ts: first `get` checks both providers in parallel and caches; second `get` does not re-check; `refresh` re-checks; fake statuses in test mode; and in apps/server/src/ai/view.test.ts: row status rules 1–4 of contracts/api.md (data-model.md JobRow.status, ProviderStatus.problem)
- [X] T036 [US1] Implement apps/server/src/ai/status.ts, apps/server/src/ai/view.ts and `view`/`refresh` in apps/server/src/ai/runtime.ts
- [X] T037 [P] [US1] Tests in apps/server/src/routes/ai.test.ts: GET /api/settings/ai returns the view (testMode, two providers, six rows, claudeModels, files, configErrors); POST /api/settings/ai/refresh re-checks
- [X] T038 [US1] Implement apps/server/src/routes/ai.ts (GET, refresh), add `ai: AiRuntime` to AppDeps in apps/server/src/app.ts, build it in apps/server/src/index.ts from env, add `fakeAiRuntime()` to apps/server/src/test-helpers.ts and pass it in existing route tests
- [X] T039 [P] [US1] Tests in apps/web/src/settings/AiSection.test.tsx: region "AI, per job"; CLI lines; six rows with labelled selects showing the settings; research shows "web tools"; Speech to text and Voices "later"; the leaves-the-machine line; test-mode notice; config error warning naming file and field; Refresh status reloads and announces
- [X] T040 [US1] Implement apps/web/src/settings/aiApi.ts, apps/web/src/settings/AiSection.tsx, apps/web/src/settings/AiJobRow.tsx, add AiSection to apps/web/src/settings/SettingsScreen.tsx, styles in apps/web/src/styles/base.css; update the LibrarySection test that asserted no provider text if needed

---

## Phase 5: User Story 2 - Change the provider, model or effort (P1)

**Goal**: selects save at once; Gemini lists come from the CLI; research stays on Claude.

**Independent Test**: change Grader to Sonnet 5.5, reload, still Sonnet; personal file holds it.

- [X] T041 [P] [US2] Tests in apps/web/src/settings/aiRows.test.ts: model options for Claude (+ custom), for Gemini (+ not offered); effort options per provider and family; switching to Gemini picks the first family and the job's default effort or the nearest offered; switching to Claude picks Opus 5.5 and the job default effort; Gemini option disabled with reason for research and when no models are listed
- [X] T042 [US2] Implement apps/web/src/settings/aiRows.ts
- [X] T043 [P] [US2] Tests in apps/server/src/routes/ai.test.ts: PUT saves and returns the view; 404 unknown job; 400 bad body; 422 Gemini for research / bad effort / bad model with `fields`; 409 invalid personal YAML
- [X] T044 [US2] Implement `saveJob` in apps/server/src/ai/runtime.ts and the PUT route in apps/server/src/routes/ai.ts
- [X] T045 [P] [US2] Tests in apps/web/src/settings/AiSection.test.tsx: changing a select sends PUT with the row's full setting and announces "Saved: …"; switching provider changes the model and effort lists; a failed save reverts the row and shows the error; disabled Gemini option for research
- [X] T046 [US2] Implement saving in apps/web/src/settings/AiSection.tsx and AiJobRow.tsx

---

## Phase 6: User Story 3 - Test a job (P2)

**Goal**: Test and Test all make one tiny call per job and show the outcome.

**Independent Test**: with the fake, Test Grader → "works"; scripted usage limit → its message.

- [X] T047 [P] [US3] Tests in apps/server/src/ai/runtime.test.ts: `test(job)` renders `system/test`, sends "Connection check." with schema `{ reply }` and a 60 s limit through the job's provider; success → ok with durationMs; AiFailure → ok false with kind and message; and in apps/server/src/routes/ai.test.ts: POST …/test returns AiTestResult, 404 for unknown job
- [X] T048 [US3] Implement `test` in apps/server/src/ai/runtime.ts and the route in apps/server/src/routes/ai.ts
- [X] T049 [P] [US3] Tests in apps/web/src/settings/AiSection.test.tsx: Test shows "Testing…", disables the button, then "works · 1.2 s" or the failure message; Test all tests the six jobs one at a time, disables itself, and announces the summary
- [X] T050 [US3] Implement Test and Test all in apps/web/src/settings/AiSection.tsx and AiJobRow.tsx

---

## Phase 7: Polish & cross-cutting

- [X] T051 [P] E2E e2e/ai-settings.spec.ts (headless, fake AI): Settings shows the test-mode notice, six rows on Claude · Opus 5.5, the leaves-the-machine line; change Grader model to Sonnet 5.5 → Saved, reload keeps it, the personal ai.yaml holds it; Test Grader → works; research's Gemini option is disabled; switch Interviewer to Gemini → Gemini models listed
- [X] T052 [P] scripts/smoke-ai.ts: opt-in live check (real runtime, tests each job once, prints results); not referenced by test:all
- [X] T053 [P] Update docs/architecture.md AI section (personal ai.yaml D-063, agy effort D-064, module `apps/server/src/ai/`, status checks, smoke:ai) and README if it lists commands
- [X] T054 Run lint, typecheck and the full suite; check 360 px and axe on /settings via e2e/a11y.spec.ts

---

## Dependencies

- Phase 1 → Phase 2 → Phase 3 (US4) → Phase 4 (US1) → Phase 5 (US2) → Phase 6 (US3) → Phase 7.
- US1's server view needs US4's runtime; US2 and US3 extend US1's route and component.
- Within a phase, [P] test tasks can be written in parallel; each implementation task follows its tests.

## Parallel examples

- Phase 3: T017, T019, T023, T025, T029 (different files) in parallel; then T018, T020, T024, T026, T030.
- Phase 4: T033, T035, T037, T039 tests in parallel.

## Implementation strategy

MVP is Phases 1–4: the AI layer plus the read-only Settings view. Then saving (US2), then tests
(US3), then the E2E journey and docs.

## Phase 8: Convergence

- [X] T055 Record in plan.md Complexity Tracking why `cliConversation` (apps/server/src/ai/process/conversation.ts), `createAiRuntime` (apps/server/src/ai/runtime.ts) and `useAiSettings` (apps/web/src/settings/AiSection.tsx) run past 30 lines, or split them per Constitution VIII (partial)
