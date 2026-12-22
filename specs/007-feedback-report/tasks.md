---
description: "Task list for 007-feedback-report"
---

# Tasks: Feedback report

**Input**: Design documents from `specs/007-feedback-report/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: TDD is required by the constitution (II). In every phase the test tasks come first and
must fail before the implementation tasks that follow them. E2E specs are headless Playwright
against the fake provider.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Move the NDJSON reader from `apps/web/src/practice/ndjson.ts` (and its test) to `apps/web/src/api/ndjson.ts`, update practice imports; export `createChannel` from `apps/server/src/practice/index.ts`
- [X] T002 [P] Add API error codes `report_exists`, `nothing_to_grade`, `session_active`, `no_rubric` to `packages/shared/src/api.ts`

## Phase 2: Foundational (rubrics and shared schemas)

- [X] T003 [P] Test (shared): rubric file accepts optional `tracks` and dimension `signals` and rejects an unknown track, in `packages/shared/src/content.test.ts` (data-model.md Rubric.tracks, RubricDimension.signals)
- [X] T004 [P] Test (shared): `GradeSchema`, `FeedbackFrontMatterSchema`, `FeedbackViewSchema`, `GradeEventSchema`, `GradeRequestSchema` accept valid shapes and reject score 0/6, 1 or 5 next steps, an unknown signal, an outline of 1 point, in `packages/shared/src/feedback.test.ts` (data-model.md Grade.*, GradeQuestion.*, FeedbackReport.*, FeedbackView.*, GradeEvent, GradeRequest)
- [X] T005 Implement rubric schema additions in `packages/shared/src/content.ts` and `RubricSchema.tracks` in `packages/shared/src/contentApi.ts` (data-model.md Rubric.tracks, RubricDimension.signals)
- [X] T006 Implement `packages/shared/src/feedback.ts` (HIRING_SIGNALS + labels, GRADING_STEPS, GradeSchema, FeedbackFrontMatterSchema, FeedbackReportSchema, fromFrontMatter/toFrontMatter mapping, FeedbackViewSchema, GradeEventSchema, GradeRequestSchema) and export it from `packages/shared/src/index.ts` (data-model.md HiringSignal; Grade.signal, Grade.summary, Grade.dimensions, Grade.questions, Grade.nextSteps; GradeQuestion.number, GradeQuestion.score, GradeQuestion.comment, GradeQuestion.strengths, GradeQuestion.gaps, GradeQuestion.highlights, GradeQuestion.outline; FeedbackReport.* incl. FeedbackReport.nextSteps and FeedbackReport.quotes; GradingStep; FeedbackView.* incl. FeedbackView.state, FeedbackView.step, FeedbackView.blocked, FeedbackView.rubric, FeedbackView.grader; GradeRequest.replace)
- [X] T007 [P] Test (server): the built-in content's five rubrics load with no issues and seeded strategy/org-design questions reference `leadership-strategy`, in `apps/server/src/content/seed.test.ts`
- [X] T008 Write the five rubric files in `content/rubrics/` (behavioral-em, behavioral-ic, people-management, leadership-strategy, general) per contracts/files.md, and add `rubric: leadership-strategy` to `content/questions/people-management/strategy/*.md` and `content/questions/people-management/org-design/*.md`

## Phase 3: User Story 1 - Get a graded report when a mock ends (P1) MVP

**Goal**: End a mock → grading → report with signal, scores, next steps; `feedback.md` saved.

**Independent test**: scripted grade; end session; report shows the signal, a score and next steps; file exists.

- [X] T009 [P] [US1] Test: `chooseRubric` (question majority, tie → earliest, missing ref ignored, type + track, id = type preferred, `general` fallback, none) in `apps/server/src/feedback/rubricChoice.test.ts` (data-model.md Rubric.tracks)
- [X] T010 [P] [US1] Test: `gradingContext` (answered questions only, signals and titles, blocked when active or nothing answered, level and track) in `apps/server/src/feedback/context.test.ts`
- [X] T011 [P] [US1] Test: grader prompts render from the real `prompts/grader/` files with the rubric (target level expectation, signals) and questions with transcripts, without the scratchpad, in `apps/server/src/feedback/graderPrompts.test.ts`
- [X] T012 [P] [US1] Test: `renderFeedbackFile` / `readFeedbackText` round trip, body generated with the comment line, invalid front matter names the dotted field, in `apps/server/src/feedback/feedbackFile.test.ts` (data-model.md FeedbackReport.*)
- [X] T013 [P] [US1] Test: feedback service: view states none/ready/invalid, a grade emits steps preparing → grading → checking → saving then done, writes `feedback.md`, records the grader setting, sends one `grader/system` call whose prompt has no scratchpad, in `apps/server/src/feedback/service.test.ts`
- [X] T014 [P] [US1] Test: routes GET/POST `/api/sessions/:id/feedback` (404, 409 session_active, 409 nothing_to_grade, NDJSON events, GET after grade reads the file) in `apps/server/src/routes/feedback.test.ts`
- [X] T015 [US1] Implement `apps/server/src/feedback/rubricChoice.ts`
- [X] T016 [US1] Implement `apps/server/src/feedback/context.ts` (data-model.md Grading context)
- [X] T017 [US1] Write `prompts/grader/system.md` and `prompts/grader/session.md` and implement `apps/server/src/feedback/graderPrompts.ts` (contracts/files.md prompts table)
- [X] T018 [US1] Implement `apps/server/src/feedback/feedbackFile.ts` (data-model.md FeedbackReport.*)
- [X] T019 [US1] Implement `apps/server/src/feedback/checkGrade.ts` dimension/question coverage (quotes kept as-is until US2) and `apps/server/src/feedback/service.ts` + `index.ts` (data-model.md FeedbackView.*, GradingStep)
- [X] T020 [US1] Implement `apps/server/src/routes/feedback.ts` and wire it in `apps/server/src/app.ts`
- [X] T021 [P] [US1] Test (web): FeedbackScreen: auto-grades when arriving with `{ grade: true }`, shows progress steps in a status region, then the AI-inferred label with rubric and model, the signal (marked in text), rubric bars and next steps; a session link with no report shows "Grade this session" and makes no POST; blocked shows the reason, in `apps/web/src/feedback/FeedbackScreen.test.tsx`
- [X] T022 [US1] Implement `apps/web/src/feedback/api.ts`, `useFeedback.ts`, `FeedbackScreen.tsx`, `SessionFacts.tsx`, `GradingPanel.tsx`, `SignalPanel.tsx`, `RubricPanel.tsx`, `NextSteps.tsx`, `ReportSource.tsx`, `index.ts`; route `/feedback/:id` in `apps/web/src/App.tsx`; remove `apps/web/src/practice/SessionSavedScreen.tsx` and its test; styles in `apps/web/src/styles/base.css`
- [X] T023 [US1] Live screen passes `{ grade: true }` on End and "See your feedback" in `apps/web/src/practice/LiveSessionScreen.tsx` (+ its test)

## Phase 4: User Story 2 - Review each answer with highlights and a stronger outline (P1)

**Goal**: per-question reviews with verified highlights and outlines; low scores open.

**Independent test**: grade with scores 2 and 4: Q1 open with highlight and outline, Q2 collapsed.

- [X] T024 [P] [US2] Test: `findQuote` (exact, case/space/quote-mark/dash differences repaired to the exact passage, trailing ellipsis, not found) in `apps/server/src/feedback/quotes.test.ts`
- [X] T025 [P] [US2] Test: `checkGrade` quote rules (evidence from any answer, highlights only from the question's answers, unmatched dropped, counts, > half dropped → invalid_output, unknown dimension dropped, missing dimension or question → invalid_output) in `apps/server/src/feedback/checkGrade.test.ts` (data-model.md FeedbackReport.quotes)
- [X] T026 [P] [US2] Test (web): `highlightSegments` (order, overlaps dropped, missing quote ignored) in `apps/web/src/feedback/highlight.test.ts`
- [X] T027 [P] [US2] Test (web): question reviews: score < 4 open, ≥ 4 collapsed; marks with kind labels; strengths, gaps, comment, outline, in `apps/web/src/feedback/QuestionReview.test.tsx`
- [X] T028 [US2] Implement `apps/server/src/feedback/quotes.ts` and the quote rules in `checkGrade.ts`
- [X] T029 [US2] Implement `apps/web/src/feedback/highlight.ts` and `QuestionReview.tsx`, used by `FeedbackScreen.tsx`

## Phase 5: User Story 3 - Retry a question (P2)

- [X] T030 [P] [US3] Test (web): `retryLink` (question source, one question, session level/persona/pushback; missing question → category source, no query) in `apps/web/src/feedback/retry.test.ts`
- [X] T031 [US3] Implement `apps/web/src/feedback/retry.ts`; Retry this question and Open question links in `QuestionReview.tsx` (primary on the lowest score; Open hidden when `missingQuestions` has the id); server fills `missingQuestions` in `service.ts` (data-model.md FeedbackView.missingQuestions)

## Phase 6: User Story 4 - Failures and grading again (P2)

- [X] T032 [P] [US4] Test (server): typed failure → `failure` event, nothing written, view keeps `failure`; invalid output (> half quotes invented) → failure; `report_exists` without replace; replace overwrites; failed replace keeps the old file; a second grade while running joins it with one AI call; a grade whose response reader goes away still finishes and saves, in `apps/server/src/feedback/service.test.ts`
- [X] T033 [P] [US4] Test (web): failure shows the message and Try again re-posts; Grade again asks to confirm, Cancel keeps, Replace posts `{ replace: true }`; invalid file shows the issue; reloading while grading attaches, in `apps/web/src/feedback/FeedbackScreen.test.tsx`
- [X] T034 [US4] Implement failures, join and replace in `apps/server/src/feedback/service.ts`; Try again, Grade again confirm and invalid state in `apps/web/src/feedback/FeedbackScreen.tsx` / `useFeedback.ts`

## Phase 7: User Story 5 - Rubrics as files (P3)

- [X] T035 [P] [US5] Test (server): a library rubric missing `dimensions.0.name` is reported naming the file and field; a library rubric with the same id replaces the built-in, in `apps/server/src/content/library.test.ts`
- [X] T036 [US5] Make any loader changes needed for rubric `tracks`/`signals` in `apps/server/src/content/parse.ts` / `references.ts`

## Phase 8: Polish & cross-cutting

- [X] T037 [P] Update "After each answer" note in `apps/web/src/practice/SetupForm.tsx` and the refusal message in `apps/server/src/practice/service.ts` (+ tests) (FR-022)
- [X] T038 E2E: `e2e/feedback.spec.ts` — run a one-question mock, See your feedback, report with Lean hire, a highlight, next steps, axe check, `feedback.md` on disk, Retry this question → Practice prefilled; add the `grader/system` answer to `e2e/fixtures/ai-script.yaml`
- [X] T039 Update `e2e/practice.spec.ts` for the feedback screen (session file path, ended early → nothing to grade)
- [X] T040 [P] Update `docs/architecture.md` (feedback module, `feedback.md` instead of `report.md`)
- [X] T041 Run `npm run test:all` (< 300 s, zero skipped)

## Dependencies

- Phase 1 → Phase 2 → US1 → US2 → (US3, US4 in parallel) → US5 → Polish.
- US2 builds on US1's `checkGrade.ts` and screen; US3 on US2's `QuestionReview.tsx`.

## Parallel examples

- Phase 2: T003, T004, T007 together; US1: T009-T014 and T021 together (separate files).

## Implementation strategy

MVP = Phases 1-3 (report with signal, scores, next steps saved to file). Then highlights and
outline (US2), retry (US3), failures and re-grade (US4), rubric loader checks (US5), polish.

## Phase 9: Convergence

- [X] T042 Make "Grade again" the primary action when the saved report is invalid (the screen otherwise has no primary action in that state) in `apps/web/src/feedback/GradingPanels.tsx` and `FeedbackScreen.tsx`, with a test in `FeedbackScreen.test.tsx` per FR-021 (partial)
