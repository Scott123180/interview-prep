# Tasks: Coding round (021)

**Input**: specs/021-coding-round/ (plan.md, spec.md, research.md, data-model.md, contracts/)
**Tests**: TDD (constitution II): test tasks come first in each phase; E2E is one headless
Playwright journey.

## Phase 1: Setup

- [X] T001 Add `codemirror`, `@codemirror/lang-python`, `@codemirror/lang-javascript`, `@codemirror/commands`, `@codemirror/state`, `@codemirror/view` to apps/web/package.json and install
- [X] T002 [P] Add read-only config/coding.yaml (data-model.md CodingConfig.silence_nudge_seconds, timeout_seconds, memory_mb, output_kb) with comments

## Phase 2: Foundational

- [X] T003 [P] Tests for generic phases in packages/shared/src/phases.test.ts (budgets scaled, usage, states) and keep packages/shared/src/design.test.ts green
- [X] T004 Extract generic phase logic to packages/shared/src/phases.ts and rebuild packages/shared/src/design.ts on it (research R6)
- [X] T005 [P] Tests for coding schemas in packages/shared/src/coding.test.ts: data-model.md CodingProblem.function (identifier), CodingProblem.languages (both required), CodingProblem.examples (1–10), CodingProblem.hidden (1–30), CodingProblem.hints (3–4), CodingProblem.compare (default exact), CodingProblem.complexity (optional); Coding phases budgets; RunResult.status enum; CodingFrontMatter round trip (run record snake_case ↔ RunResult); CodingConfig.silence_nudge_seconds range
- [X] T006 Implement packages/shared/src/coding.ts per data-model.md CodingProblem.function, CodingProblem.languages, CodingProblem.examples, CodingProblem.hidden, CodingProblem.constraints, CodingProblem.hints, CodingProblem.complexity, CodingProblem.compare, RunResult.status, RunResult.hidden, CodingFrontMatter.timeline, CodingFrontMatter.last_run, CodingFrontMatter.final (languages, CodingProblemSchema, CODING_PHASES, RunResult, CodingFrontMatter, CodingView, CodeSaveRequest, RunRequest, HintResponse, RuntimesView, CodingConfigSchema) and export from packages/shared/src/index.ts
- [X] T007 Add the optional `coding` block to QuestionFrontMatterSchema in packages/shared/src/content.ts and `coding` (without hidden, with hiddenCount) to QuestionSchema in packages/shared/src/contentApi.ts; parse in apps/server/src/content/parse.ts keeping hidden tests server-side (content snapshot keeps the full problem; API strips hidden), questionFile KNOWN_KEYS in apps/server/src/questionBank/questionFile.ts; tests in apps/server/src/content/parse.test.ts
- [X] T008 [P] Runner tests in apps/server/src/coding/runner.test.ts (real Python and Node, timeout 1.5 s): pass/fail with actual vs expected; exception reported; load error (syntax, missing function); infinite loop killed by the timeout with completed tests kept; output flood capped (status output_limit) and per-test stdout capped; Node fetch to 127.0.0.1 fails; Node write outside the temp dir refused; Python socket blocked; Python subprocess blocked; temp dir removed; hidden tests reported as counts only; unordered compare
- [X] T009 Implement apps/server/src/coding/harness/harness.py and harness.mjs (research R3) and apps/server/src/coding/runner.ts (research R2) with apps/server/src/coding/display.ts (data-model.md RunTestResult.input ≤ 500 chars, RunTestResult.stdout ≤ 4 KB, RunResult.output ≤ 8 KB kept, RunResult.durationMs)
- [X] T010 [P] Tests and implementation of Python discovery in apps/server/src/coding/python.ts (+ python.test.ts) (research R10) and config loading in apps/server/src/coding/config.ts (+ config.test.ts); export from apps/server/src/coding/index.ts
- [X] T011 Round seam: apps/server/src/practice/round.ts (Round interface), apps/server/src/practice/designRound.ts (020 design as a Round), liveSession.ts uses `round` and exposes `update`, `interject`; service.ts keeps design operations; all of apps/server/src/practice/designSession.test.ts and liveSession.test.ts stay green (research R1)
- [X] T012 [P] Seed `coding:` blocks on 7 coding questions in content/questions/coding/** (easy, medium, hard; data-model.md CodingProblem.*) and a seed test in apps/server/src/content/seed.test.ts that every block's reference solutions pass (solutions kept in apps/server/src/coding/seedSolutions.test.ts)

## Phase 3: User Story 1 - Solve a problem and run its tests (P1) — MVP

**Independent test**: start a coding session, save a correct solution, Run → all examples pass, Submit → hidden counts; `solution.py` exists.

- [X] T013 [P] [US1] Coding round tests in apps/server/src/practice/codingRound.test.ts (fake runner): create plans one question with a coding block (data-model.md CodingView.problem), saveCode writes the file and sets the language (data-model.md CodingFrontMatter.language), run records lastRun and runs count, submit records final, run refused while running (`run_busy`) and after end, front matter round trip through the session file
- [X] T014 [P] [US1] Route tests in apps/server/src/routes/practiceCoding.test.ts: POST /sessions type coding, PUT code, POST run (fake runner), GET /coding/runtimes, `not_coding` for other sessions
- [X] T015 [US1] Implement apps/server/src/practice/codingRound.ts (state, saveCode, run, view, front matter; data-model.md CodingView.problem, CodingView.code, CodingView.running, CodingView.silenceMs, CodingFrontMatter.language, CodingFrontMatter.runs; code ≤ 100,000 chars per contracts/api.md), store.ts (writeSolution, read solutions), sessionView.ts (coding from file), selection filter for coding blocks, service.ts wiring, LATER_TYPES without coding in packages/shared/src/practiceApi.ts, front matter in packages/shared/src/sessionFile.ts
- [X] T016 [US1] Routes in apps/server/src/routes/practice.ts (code, run) and apps/server/src/routes/coding.ts (runtimes); wire the runner and config in apps/server/src/app.ts
- [X] T017 [P] [US1] Web tests (editor mocked) in apps/web/src/practice/CodingLayout.test.tsx: problem panel, language switch keeps per-language code, Reset confirms, Run shows results, Submit shows hidden counts, Python missing disables Run, autosave
- [X] T018 [US1] Web coding module: apps/web/src/coding/editor/CodeMirrorEditor.tsx (only CodeMirror importer, indentWithTab, read-only mode), LazyEditor.tsx, CodePanel.tsx, TestResults.tsx, ProblemPanel.tsx, useCodeDraft.ts, api.ts, index.ts
- [X] T019 [US1] apps/web/src/practice/CodingLayout.tsx, extract apps/web/src/practice/InterviewerPane.tsx from DesignLayout, branch in LiveSessionScreen.tsx, setup default 45 min for coding in setupForm.ts, Practice this question on coding questions with a coding block (others: "This problem has no tests yet.") in apps/web/src/questionBank/QuestionDetailScreen.tsx; generic props for apps/web/src/design/PhaseTracker.tsx

## Phase 4: User Story 2 - The interviewer reads the code and results (P1)

**Independent test**: changed code appears in the interviewer message with line numbers; unchanged code is not resent; a new run summary is sent once.

- [X] T020 [P] [US2] Tests in apps/server/src/practice/codingPrompts.test.ts and codingRound.test.ts: open message has statement, signature, examples and constraints but no hidden tests or hints; answer message has phase, numbered code when its hash changed, results summary when changed, instruction by step; resume sends code and results again; phase change and NEXT_PHASE suggestion
- [X] T021 [US2] Prompts prompts/interviewer/coding.md, coding-open.md, coding-answer.md, coding-phase.md, coding-code.md, coding-results.md, coding-step.md, coding-step-over.md, coding-step-wrap-up.md; apps/server/src/practice/codingPrompts.ts; codingRound turn logic (steps via designStep-like `codingStep` in steps.ts)

## Phase 5: User Story 3 - Hint ladder (P2)

- [X] T022 [P] [US3] Tests in codingRound.test.ts: rung 1–2 prepared (data-model.md CodingFrontMatter.hints rung, at_ms, source), rung 3 tailored through the coach job (FakeProvider), coach failure falls back with a note, `no_more_hints`; route test POST hints; web test of HintLadder in apps/web/src/coding/HintLadder.test.tsx
- [X] T023 [US3] Implement hints in apps/server/src/practice/codingRound.ts (data-model.md CodingFrontMatter.hints rung, at_ms, text, source), prompts/coach/coding-hint.md, route POST /sessions/:id/hints, apps/web/src/coding/HintLadder.tsx

## Phase 6: User Story 4 - Silence nudge (P2)

- [X] T024 [P] [US4] Tests: apps/web/src/coding/silence.test.ts (pure due/blocked logic with an injected clock), useSilence with fake timers in apps/web/src/coding/useSilence.test.tsx; server nudge in codingRound.test.ts (refused while busy, running, paused or not waiting; adds a follow-up; recorded in data-model.md CodingFrontMatter.nudges; next answer message mentions it); route POST nudge
- [X] T025 [US4] Implement prompts/interviewer/coding-nudges.md and coding-nudged.md, nudge in codingRound.ts (data-model.md CodingFrontMatter.nudges) and liveSession.interject, route, apps/web/src/coding/silence.ts, useSilence.ts, "Silent m:ss" tag in CodingLayout

## Phase 7: User Story 5 - Graded with a coding rubric (P1)

- [X] T026 [P] [US5] Tests in apps/server/src/feedback/codingReview.test.ts and service.test.ts: grader request has numbered code, results, hints, nudges, phases; report.coding (data-model.md ReportCoding.tests, ReportCoding.comments ≤ 12 and line ≥ 1, ReportCoding.hints, ReportCoding.complexity, ReportCoding.independence_cap); independence capped; non-coding sessions unchanged; feedback file round trip; finish() runs the auto final evaluation when code changed since submit (codingRound.test.ts)
- [X] T027 [US5] content/rubrics/coding.yaml (six dimensions, every EM and IC level); prompts/grader/coding.md, grader/session.md `coding` variable, grader/system.md line comments; GradeSchema codeComments/complexity and ReportCodingSchema in packages/shared/src/feedback.ts; apps/server/src/feedback/codingReview.ts (data-model.md ReportCoding.tests, ReportCoding.hints, ReportCoding.complexity, ReportCoding.comments, ReportCoding.phases, ReportCoding.independence_cap), graderPrompts.ts, service.ts, feedbackFile.ts body sections; `finish()` in codingRound.ts and its call from liveSession end and closing (FR-019)
- [X] T028 [P] [US5] Web test and implementation apps/web/src/feedback/CodingReview.tsx (+ FeedbackScreen.test.tsx cases): Tests, Code comments by line, Complexity, Hints used, Phase review reused from DesignReview

## Phase 8: User Story 6 - Final code in History (P2)

- [X] T029 [P] [US6] Web test in apps/web/src/history/SessionScreen.test.tsx: coding session shows "Final code" (read-only editor, mocked) and "Test results"; missing code says so
- [X] T030 [US6] Implement apps/web/src/coding/CodeView.tsx and the History section in apps/web/src/history/SessionScreen.tsx

## Phase 9: Polish & cross-cutting

- [X] T031 E2E journey e2e/coding.spec.ts (headless): open coding problem → type solution via the editor → Run shows example results → hint 1 → Submit → End → report shows tests and hints → History shows the code; fake interviewer and grader in e2e/fixtures/ai-script.yaml; axe finds no serious violations on the live coding screen and the report (FR-023)
- [X] T032 [P] Graded coding fixture session in e2e/fixtures/library/sessions/ and gate screenshots in e2e/screenshots/screens.ts (live coding with fixture code and results, coding report)
- [X] T033 [P] docs/architecture.md "Code editor and runner (M7)" updated with the sandbox and the round seam
- [ ] T034 Full check `npm run test:all` < 300 s, zero skipped; record bundle impact

## Dependencies

Setup → Foundational (T004 before T006 phases; T009 before US1; T011 before US1) → US1 → US2 →
US3/US4 (independent) → US5 → US6 → Polish. US3, US4, US6 can run in parallel after US2.

## Parallel examples

- Foundational: T003, T005, T008, T010, T012 in parallel (different files).
- US1: T013, T014, T017 tests in parallel; then T015 → T016; T018 → T019.

## Implementation strategy

MVP = Phases 1–3 (edit and run code in a live session). Then the interviewer (US2), hints and
nudges, grading, History, and the E2E journey with screenshots.

## Phase 10: Convergence

- [X] T035 Restart the silence clock when a hint is requested (add the hint count to the activity key in apps/web/src/practice/CodingLayout.tsx, with a test in CodingLayout.test.tsx) per FR-014 (partial)
- [X] T036 Add a runner test that a Python program allocating far past `memory_mb` stops with a memory error, and the run still reports in apps/server/src/coding/runner.test.ts per FR-009 / Edge Cases (partial)
- [X] T037 Add a runner test that TypeScript using syntax type stripping cannot erase (an `enum`) is reported as a load error with a plain message in apps/server/src/coding/runner.test.ts per Edge Cases (partial)
