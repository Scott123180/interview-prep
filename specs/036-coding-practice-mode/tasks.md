# Tasks: Coding practice mode (036)

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/ in this folder.
TDD: in every phase the test tasks come first and must fail before the code they cover.
E2E tasks are headless Playwright specs.

## Phase 1: Setup

- [x] T001 Read the existing round (apps/web/src/practice/CodingLayout.tsx, apps/web/src/coding/*) and the base.css coding rules; note the class names the new workspace replaces (no file change)

## Phase 2: Foundational (shared schemas and the workspace shell)

- [x] T002 [P] Tests for the solo schemas and pure rules in packages/shared/src/solo.test.ts: front matter parse (data-model.md `solo` block, every key), result derivation (solved / solved-with-help / not-solved), problem status, best, next-problem order (research R7), filters (pattern, difficulty, status, level, search), countdown minutes by difficulty, summary line text
- [x] T003 [P] Tests in packages/shared/src/sessionFile.test.ts: an interview file without persona fails naming the field; a solo file (data-model.md Solo attempt file) without persona, pushback, feedback, length and ai parses
- [x] T004 Implement packages/shared/src/solo.ts (schemas from contracts/api.md and data-model.md; pure rules) and export it from packages/shared/src/index.ts
- [x] T005 Make the interview fields optional when `solo` is set in packages/shared/src/sessionFile.ts (superRefine, D-560); fix the server call sites that read them (apps/server/src/practice/sessionView.ts, apps/server/src/history/entries.ts)
- [x] T006 [P] Tests for the splitter rules (clamp, 5% steps, Home/End, reset, stored values clamped) in apps/web/src/coding/workspace/splitter.test.ts
- [x] T007 [P] Implement apps/web/src/coding/workspace/splitter.ts and useWorkspaceSizes.ts (localStorage per kind)
- [x] T008 [P] Component tests in apps/web/src/coding/workspace/Workspace.test.tsx: separators keyboard (arrows, Home, End, double-click), console Hide folds to the summary, narrow mode shows a tab bar with one area at a time, Ctrl+Enter / Ctrl+Shift+Enter call run and submit, F6 moves focus between regions, `?` opens the shortcuts list
- [x] T009 Implement apps/web/src/coding/workspace/ (Workspace.tsx, Splitter.tsx, Console.tsx, PaneTabs.tsx, ShortcutsDialog.tsx, useLayoutMode.ts, useShortcuts.ts, index.ts) and the workspace CSS in apps/web/src/styles/base.css (one window, panes scroll, pills `flex: none; white-space: nowrap`)
- [x] T010 Make the editor fill its pane (apps/web/src/coding/LazyEditor.tsx class option; CSS height from the pane) and add a toolbar-only `CodeToolbar` (language, Reset, Run, Submit, primary chosen by the caller) in apps/web/src/coding/CodePanel.tsx

## Phase 3: User Story 1 - The interview round fits one window (P1)

**Goal**: 021's round on the workspace (layout A). **Independent test**: E2E at 1280 × 800.

- [x] T011 [P] [US1] Component tests apps/web/src/practice/RoundHeader.test.tsx: wide shows all phase times and the AI line; mid (<1280) upcoming phases without times and the AI in the title tooltip; narrow (<1080) a Phase menu that sets the phase; Pause/Resume/End
- [x] T012 [P] [US1] Update apps/web/src/practice/CodingLayout.test.tsx for the new layout: Problem / Hints / Transcript tabs, the dock with the latest turn, silence tag and one input, console results, Run tests primary
- [x] T013 [P] [US1] VoicePanel test for Ctrl+Shift+M start and stop from inside a text field in apps/web/src/voice/VoicePanel.test.tsx
- [x] T014 [US1] Implement apps/web/src/practice/RoundHeader.tsx (compact PhaseStepper and phase menu) and apps/web/src/practice/InterviewerDock.tsx
- [x] T015 [US1] Rebuild apps/web/src/practice/CodingLayout.tsx on the workspace; LiveSessionScreen passes the coding layout its own header; HintLadder and TestResults get compact variants for panes (apps/web/src/coding/HintLadder.tsx, TestResults.tsx)
- [x] T016 [US1] Add the Ctrl+Shift+M toggle to apps/web/src/voice/VoicePanel.tsx (only when push to talk; the round turns it on)
- [x] T017 [US1] Update e2e/coding.spec.ts: one window at 1280 × 800 (document height = window), answer input visible beside the editor, results in the "Test results" region, splitter keys, header controls never overflow at 1440, 1200, 1000 and 360 px, axe

## Phase 4: User Story 2 - Solve a problem on your own (P1)

**Goal**: Solve problems tab, solving screen, attempt files. **Independent test**: E2E list → Submit → Result → History row.

- [x] T018 [P] [US2] Tests for the attempt file in apps/server/src/solo/file.test.ts: render then read keeps every field (data-model.md Solo attempt file, `solo.*`), the body heading, status transition to completed at the first passing Submit
- [x] T019 [P] [US2] Service tests in apps/server/src/solo/service.test.ts with a fake runner: problems list with status from facts, create on first edit, save keeps max time (D-562), run and submit, solved sets `completed` and `first_submit`, a second run while one runs is refused, hints one at a time (prepared only), approach unlocks hints and complexity, opening a problem resumes the newest unsolved attempt, a solved one gives no open attempt
- [x] T020 [P] [US2] Route tests in apps/server/src/routes/solo.test.ts for every route in contracts/api.md (happy path and the named errors)
- [x] T021 [US2] Export the session store and renderer from apps/server/src/practice/index.ts; refuse solo files as interviews in apps/server/src/practice/service.ts (`get` answers 409 `not_interview`)
- [x] T022 [US2] Implement apps/server/src/solo/file.ts, service.ts, index.ts and apps/server/src/routes/solo.ts; wire in apps/server/src/app.ts. Fields per data-model.md: Solo attempt file `status` (active/completed transition), `type` (`solo-coding`), `solo.timer` (enum), `solo.time_ms` (max rule), `solo.solved` (first passing Submit), `solo.hints`, `solo.approach_at_ms`, `solo.reference_at_ms`, `solo.review`
- [x] T023 [US2] History facts and entries for solo (apps/server/src/history/facts.ts `solo`, entries.ts `solo`, status, type name "Solo coding") with tests in apps/server/src/history/facts.test.ts, entries.test.ts and attempts.test.ts (attempts at a question include solo ones)
- [x] T024 [P] [US2] Web tests apps/web/src/solo/SolveProblems.test.tsx (filters, empty and all-solved messages, Start next problem target, Only my level shown only with a level) and apps/web/src/solo/SoloScreen.test.tsx (no attempt until the first edit, Submit primary, Result tab content, timer choice, Show approach, Next problem, Solve again in another language starts a new attempt in the chosen language)
- [x] T025 [US2] Implement apps/web/src/solo/ (api.ts, prefs.ts, filters store, SolveProblems.tsx, SoloScreen.tsx, SoloHeader.tsx, ResultPanel.tsx, AttemptsTab.tsx, useSoloAttempt.ts, useSoloClock.ts, index.ts); route `/solo/:questionId` in apps/web/src/App.tsx (focus mode)
- [x] T026 [US2] Third Practice tab in apps/web/src/practice/PracticeScreen.tsx (`?tab=solve`, `pattern=`), test in PracticeScreen.test.tsx
- [x] T027 [US2] E2E e2e/solo-coding.spec.ts: Practice › Solve problems → open a problem → Run tests → Submit passing code → Result "Solved" → History "Solo coding" row → read-only view; axe; 360 px tab bar; solo header controls never overflow at 1440, 1200, 1000 and 360 px (SC-003)

## Phase 5: User Story 3 - Hints, approach, review, reference (P2)

- [x] T028 [P] [US3] Tests apps/server/src/solo/review.test.ts (fake provider: prompt holds problem, numbered code, results; schema checked; saved with provider/model/effort; failure saves nothing) and reference tests in service.test.ts (409 before a Submit, 404 without a file, solved-with-help)
- [x] T029 [US3] Implement apps/server/src/solo/review.ts, prompts/grader/solo-review.md, the reference read in service.ts; fake script entry `grader/solo-review` in e2e/fixtures/ai-script.yaml
- [x] T030 [P] [US3] Web tests for ReviewCard and ReferenceCard (says what is sent and to whom; Try again on failure) in apps/web/src/solo/ResultPanel.test.tsx
- [x] T031 [US3] Implement ReviewCard and ReferenceCard in apps/web/src/solo/ResultPanel.tsx; extend e2e/solo-coding.spec.ts with Review and Show reference

## Phase 6: User Story 4 - History, Trends, plan, other ways in (P2)

- [x] T032 [P] [US4] Plan credit tests in apps/server/src/plan/progress.test.ts (solved solo counts for a coding drill and a question drill, not a mock; unsolved never) and apps/server/src/plan/readiness.test.ts (solo attempts never change readiness)
- [x] T033 [P] [US4] Trends solo card tests in apps/server/src/trends/compute.test.ts (solved by pattern, first-Submit rate, median, hints per solve, window)
- [x] T034 [US4] Implement plan credit (apps/server/src/plan/progress.ts) and the solo card (apps/server/src/trends/compute.ts, service.ts; packages/shared/src/trendsApi.ts)
- [x] T035 [P] [US4] Web tests: History solo row and link (apps/web/src/history/HistoryScreen.test.tsx), SoloAttemptScreen read-only (apps/web/src/solo/SoloAttemptScreen.test.tsx), TrendsPanel solo card, question page "Solve on your own", SetupForm Coding mode, PickCard second action
- [x] T036 [US4] Implement History solo rows (apps/web/src/history/SessionList.tsx), SoloAttemptScreen at `/history/solo/:id`, TrendsPanel solo card, attempts card link for solo, "Solve on your own" in apps/web/src/questionBank/QuestionDetailScreen.tsx, Coding Mode choice in apps/web/src/practice/SetupForm.tsx, the pick card action in apps/web/src/picks/PickCard.tsx

## Phase 7: Polish

- [x] T037 Screenshots for the gate in e2e/screenshots/screens.ts (live coding new layout, live coding narrow, Solve problems, solo solving, solo result with review, solo attempt in History)
- [x] T038 Update docs/architecture.md (Feature 036 as built) and docs/wireframes/README.md if needed
- [x] T039 Run `npm run test:all`, fix, record duration and counts (64.1 s; 3658 vitest + 86 e2e passing, 0 skipped; D-573)

## Dependencies

Phase 2 blocks all. US1 (Phase 3) and US2 (Phase 4) are independent after Phase 2. US3 needs US2's
service and screen. US4 needs US2's facts.

## Parallel examples

- T002, T003, T006, T008 in parallel; T018, T019, T020, T024 in parallel.

## Implementation strategy

MVP: Phase 2 + US1 + US2 (the round rework and a working solo mode). Then US3 and US4.

## Phase 8: Convergence

- [x] T040 Check in e2e/coding.spec.ts that the editor shows at least 20 lines at 1280 × 800 with the console at its start size, and that the round is one window tall at 1440 × 900, per SC-002 and SC-001 (partial)
