---
description: "Tasks for 033 container runner and more languages"
---

# Tasks: Container runner and more languages

**Input**: `specs/033-container-runner-and-languages/` (plan.md, spec.md, research.md, data-model.md,
contracts/api.md, quickstart.md)

**Tests**: TDD is required by the constitution: in every phase the test tasks come first and must
fail before the code that makes them pass. E2E tasks are headless Playwright specs.

## Phase 1: Setup

- [X] T001 Add `@codemirror/lang-java`, `@codemirror/lang-cpp`, `@codemirror/lang-go` and `@codemirror/legacy-modes` to `apps/web/package.json` and install
- [X] T002 [P] Write `config/coding-images.yaml` (data-model.md Config: coding-images.yaml `images.*.label`, `size_mb`, `pull`/`build`) and `config/coding-images/go.Containerfile`, `config/coding-images/cpp.Containerfile` with digest-pinned `FROM` lines (research R3)
- [X] T003 [P] Extend `config/coding.yaml` with `compile_timeout_seconds`, `processes`, `cpus`, `scratch_mb`, `runtime` and update its comments (data-model.md Config: coding.yaml)

## Phase 2: Foundational (blocks every story)

- [X] T004 [P] Unit tests for the neutral signature in `packages/shared/src/codingTypes.test.ts`: parse `name(p: T) -> R`, reject unknown types and reserved names with the allowed types, render signatures and starters for all seven languages, check test args against parameter types (data-model.md CodingProblem.signature, CodingProblem.examples)
- [X] T005 Implement `packages/shared/src/codingTypes.ts` (research R4) so T004 passes
- [X] T006 [P] Unit tests in `packages/shared/src/coding.test.ts` for the problem schema: new form (`signature`, `todo`, `starters`) yields all seven `languages`; the 021 form stays valid with only its languages; exactly one of `signature`/`function`; arg errors name `examples.N.args.M` (data-model.md CodingProblem input and output)
- [X] T007 Update `packages/shared/src/coding.ts`: `LANGUAGES` (7), `LANGUAGE_NAMES`, `SOLUTION_FILES` (data-model.md Language.solution file), the schema with transform (data-model.md CodingProblem.signature, CodingProblem.todo, CodingProblem.starters, CodingProblem.languages, CodingProblem.function), partial `languages` maps in summary and views, `CodingView.code` per language, and the views (data-model.md ContainerRuntimeView.tool, ContainerRuntimeView.cpuLimit, CodingImageView.state, CodingSetupView.running, CodingSetupView.done, CodingSetupView.total, RuntimesView.languages)
- [X] T008 [P] Unit tests for comparison in `packages/shared/src/codingCompare.test.ts` (float tolerance, bool vs number, unordered with key-sorted objects, nested lists, maps)
- [X] T009 Implement `packages/shared/src/codingCompare.ts` from 021's harness rules
- [X] T010 Migrate the seven seed problems in `content/questions/coding/**` to `signature:` + `todo:` and run the content seed tests
- [X] T011 [P] Unit tests for config in `apps/server/src/coding/config.test.ts`: new keys with ranges, `coding-images.yaml` validation (pull refs end in a sha256 digest, build files exist with pinned FROM lines, every language has an image)
- [X] T012 Implement `apps/server/src/coding/config.ts` (data-model.md Config: coding.yaml, Config: coding-images.yaml)

## Phase 3: User Story 2 - Code runs isolated in a container (P1)

**Goal**: every run happens in a fresh locked-down container. **Independent test**: runner tests
for network, writes, loops, output flood and stragglers.

- [X] T013 [P] [US2] Unit tests for detection in `apps/server/src/coding/detect.test.ts` with recorded `podman info` / `docker info` output and failures (rootless, cpu controller, daemon unreachable message, preference order, forced tool)
- [X] T014 [P] [US2] Unit tests for run arguments in `apps/server/src/coding/command.test.ts`: every flag of research R2, `--cpus` only when supported, memory twice `memory_mb`, labels, name, read-only mount, `--pull=never`, inner `timeout`
- [X] T015 [US2] Implement `apps/server/src/coding/detect.ts` and `apps/server/src/coding/command.ts`
- [X] T016 [P] [US2] Unit tests for glue generation in `apps/server/src/coding/glue.test.ts` (Java `Call.java`, C++ `main.cpp`, Go `call.go` for each seed signature shape)
- [X] T017 [US2] Implement `apps/server/src/coding/glue.ts` and `apps/server/src/coding/languages.ts` (files, compile and run scripts per language; research R5)
- [X] T018 [US2] Rewrite the harnesses in `apps/server/src/coding/harness/` to report values (`harness.py`, `harness.mjs`) and add `Harness.java`, `harness.hpp`, `harness.go`, `harness.rb`
- [X] T019 [US2] Real-container tests in `apps/server/src/coding/runner.test.ts` (shared check failing with the setup command when the tool or an image is missing): pass/fail with actual values, printed output, errors with lines, compile errors (Java, C++, Go), load errors, network refused, write to `/usr` refused, timeout kills and removes the container, output flood, memory error, hidden counts, unordered compare
- [X] T020 [US2] Implement `apps/server/src/coding/collect.ts` (start and compile markers) and the container runner in `apps/server/src/coding/runner.ts`; remove `python.ts`, its test and the host runner
- [X] T021 [P] [US2] Unit tests for straggler cleanup in `apps/server/src/coding/service.test.ts` (removes containers of dead owners only)
- [X] T022 [US2] Implement cleanup at start in `apps/server/src/coding/service.ts` and wire `apps/server/src/app.ts`, `apps/server/src/index.ts`

## Phase 4: User Story 1 - Solve in the language I interview in (P1)

**Goal**: seven languages in the round. **Independent test**: seed matrix and the coding E2E.

- [X] T023 [P] [US1] Reference solutions in every language in `apps/server/src/coding/seedSolutions.fixtures.ts` and the seed matrix in `apps/server/src/coding/seedProblems.test.ts` (every problem × language passes all tests; generated starters load)
- [X] T024 [P] [US1] Tests in `apps/server/src/practice/codingRound.test.ts` and `apps/server/src/routes/practiceCoding.test.ts`: runs and saves in new languages, `language_unavailable` for 021-form problems, the signature passed to the runner
- [X] T025 [US1] Update `apps/server/src/practice/codingRound.ts`, `apps/server/src/practice/store.ts` (data-model.md Language.solution file) and `apps/server/src/practice/codingPrompts.ts` (prompt shows the neutral signature and the language in use)
- [X] T026 [P] [US1] Component tests in `apps/web/src/coding/*.test.tsx`: the language list shows the problem's languages, marks ones not set up, keeps code per language
- [X] T027 [US1] Update `apps/web/src/coding/CodePanel.tsx`, `useCodeDraft.ts`, `ProblemPanel.tsx`, `editorProps.ts` and `editor/CodeMirrorEditor.tsx` (per-language lazy modes, research R7)
- [X] T028 [US1] Extend `e2e/coding.spec.ts`: switch to Go, run a Go solution, see it pass, switch back to Python with the code kept

## Phase 5: User Story 3 - Code runner status and setup in Settings (P2)

**Goal**: Settings shows the tool, the images and one-press setup. **Independent test**: component
tests with a mocked API; E2E sees the ready state.

- [X] T029 [P] [US3] Unit tests for image state and setup in `apps/server/src/coding/images.test.ts` (fake tool: missing → setting_up → ready, failure names the image, second start returns the running setup, nothing missing)
- [X] T030 [US3] Implement `apps/server/src/coding/images.ts` and the service view, setup and check in `apps/server/src/coding/service.ts` (data-model.md CodingImageView.state transitions, CodingSetupView.current, CodingSetupView.error); a finished setup refreshes the runner's image cache so an open round uses new images at once
- [X] T031 [P] [US3] Route tests in `apps/server/src/routes/coding.test.ts` for `GET /coding/runtimes`, `POST /coding/check`, `POST /coding/setup` (contracts/api.md)
- [X] T032 [US3] Implement the routes in `apps/server/src/routes/coding.ts` and the script `scripts/coding-images.ts` with `npm run coding:images` in `package.json`
- [X] T033 [P] [US3] Component tests in `apps/web/src/settings/CodeRunnerSection.test.tsx`: ready line, no tool with install command, missing images with the setup button and size, progress while running, failure, Check again
- [X] T034 [US3] Implement `apps/web/src/settings/CodeRunnerSection.tsx`, its API client and place it after Voices in `SettingsScreen.tsx`
- [X] T035 [US3] Extend `e2e/settings.spec.ts` with the Code runner section; add gate screenshot entries for Settings (Code runner) and the live coding screen with the language list in `e2e/screenshots/`

## Phase 6: User Story 4 - One signature for every language (P3)

**Goal**: authoring with one line. **Independent test**: T004/T006 plus a 021-form fixture loaded
through the content library.

- [X] T036 [US4] Content test in `apps/server/src/content/*.test.ts`: a 021-form coding question in a library folder loads with Python and TypeScript only; a bad signature names the file and field

## Phase 7: Polish

- [X] T037 Measure fresh-container latency per language and the editor bundle per mode (`vite build`); record in `docs/decisions.md`
- [X] T038 Update `docs/architecture.md` (coding section) and the README note in `config/coding.yaml`
- [X] T039 Run `npm run test:all`; profile and fix if over budget; record the added time

## Dependencies

Phase 1 → Phase 2 → US2 (runner) → US1 (round, editor) and US3 (settings) in parallel → US4 →
Polish. US1's seed matrix needs the runner (T020) and images set up.

## Parallel examples

- Phase 2: T004, T006, T008, T011 together.
- US2: T013, T014, T016 together; T021 alongside T019.
- US3: T029, T031, T033 together.

## Implementation strategy

MVP is US2 + US1 (code runs in containers in seven languages). US3 makes setup reachable from
Settings; US4's legacy check closes the authoring story.

## Phase 8: Convergence

- [X] T040 Re-read the runtimes after each run in `apps/web/src/coding/CodePanel.tsx`, so a language set up in Settings while the round is open loses its "(not set up)" mark and warning without a reload, with a component test, per Edge Cases (image set up while a round is open) (partial)
