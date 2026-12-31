# Tasks: Live answer polish

**Input**: design documents in `specs/026-live-answer-polish/` (plan.md, spec.md, research.md,
data-model.md, contracts/api.md, quickstart.md)

**Tests**: TDD is required by the constitution: in every phase the test tasks come first and must
fail before the implementation tasks that follow. E2E tasks are headless Playwright specs.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

No setup: existing workspaces and tooling.

## Phase 2: Foundational (shared schemas)

- [x] T001 [P] Tests in `packages/shared/src/delivery.test.ts` for `TimeToStartEntrySchema` (data-model.md TimeToStartEntry.answer, TimeToStartEntry.seconds) and `summarizeStarts` (null for none, average to one decimal, first equal longest)
- [x] T002 [P] Tests in `packages/shared/src/sessionFile.test.ts` that `time_to_start` parses (data-model.md Session front matter.time_to_start), defaults to `[]`, and a bad entry names the field
- [x] T003 Implement `TimeToStartEntrySchema`, `MAX_START_MS`, `summarizeStarts` in `packages/shared/src/delivery.ts`; `time_to_start` in `packages/shared/src/sessionFile.ts`; `TurnRequest.startMs` (data-model.md API shapes TurnRequest.startMs), `SessionView.timeToStart` (data-model.md SessionView.timeToStart) and `TurnFailure.detail` (data-model.md TurnFailure.detail) in `packages/shared/src/practiceApi.ts`

## Phase 3: User Story 4 - Grading does not fail on an over-long answer (P1)

**Goal**: D-421 root-cause fix, retry and visible detail. **Independent test**: fake provider grades with too many items, an unusable answer once, twice.

- [x] T004 [P] [US4] Tests in `apps/server/src/ai/claude/events.test.ts`: `structured_output: null` with JSON result text is used; JSON inside one ```json fence is used; prose gives `invalid_output` whose detail starts `No structured output; the model wrote:` and quotes at most 200 characters
- [x] T005 [P] [US4] Tests in `apps/server/src/feedback/limits.test.ts` for `capGrade`: each list cut to `GRADE_LIMITS` keeping the first items, summary over 600 characters cut at a word boundary ending with "…", a grade within limits unchanged
- [x] T006 [P] [US4] Tests in `packages/shared/src/feedback.test.ts` (or existing) that `GradeSchema` accepts 6 gaps, 7 outline points, 5 next steps and a 700-character summary, still rejects 1 next step and 1 outline point (data-model.md Grade.GradeSchema)
- [x] T007 [P] [US4] Tests in `apps/server/src/feedback/service.test.ts`: an unusable first answer then a valid one saves the report and emits a `retrying` step; two unusable answers end in a failure with `detail`; a timeout is not retried
- [x] T008 [P] [US4] Tests in `apps/web/src/feedback/FeedbackScreen.test.tsx`: the `retrying` step reads "Step 2 of 4: Asking again: the first answer couldn't be used"; a failure with detail shows a closed "Technical detail" disclosure holding it
- [x] T009 [US4] Implement the `structuredOf` fallback in `apps/server/src/ai/claude/events.ts`
- [x] T010 [US4] Remove upper caps from `GradeSchema`, add `GRADE_LIMITS` (data-model.md Grade.GRADE_LIMITS) and the `retrying` step (data-model.md Grade.GradingStepSchema) in `packages/shared/src/feedback.ts`
- [x] T011 [US4] Implement `capGrade` in `apps/server/src/feedback/limits.ts`; one retry on `invalid_output` with the `retrying` step and `detail` in the failure in `apps/server/src/feedback/service.ts`
- [x] T012 [US4] State the limits in `prompts/grader/system.md` (summary at most 600 characters, at most 4 evidence quotes per dimension, at most 8 highlights per question)
- [x] T013 [US4] Retry label and Technical detail disclosure in `apps/web/src/feedback/GradingPanels.tsx` and `apps/web/src/feedback/FeedbackScreen.tsx`

## Phase 4: User Story 1 - One answer box for the chosen mode (P1)

**Goal**: D-420. **Independent test**: push to talk shows only the mic panel; Typing only the typed box.

- [x] T014 [P] [US1] Tests in `apps/web/src/practice/LiveSessionScreen.test.tsx`: push to talk shows the "Voice answer" region and no "Your answer" textbox; choosing Typing shows the textbox with the earlier draft and no voice region
- [x] T015 [P] [US1] Test in `apps/web/src/voice/VoicePanel.test.tsx` that a microphone failure message points to "Answer by"
- [x] T016 [US1] `AnswerArea` renders `VoicePanel` or `AnswerBox` in `apps/web/src/practice/LiveSessionScreen.tsx`; update comments in `apps/web/src/practice/AnswerBox.tsx`
- [x] T017 [US1] Point microphone messages to "Answer by" in `apps/web/src/voice/recorder.ts` and `apps/web/src/voice/useVoiceAnswer.ts`

## Phase 5: User Story 2 - Time to start answering (P1)

**Goal**: D-417. **Independent test**: wait, start, send; the time shows live, in the file, on the report and in Trends.

- [x] T018 [P] [US2] Tests in `apps/web/src/practice/startClock.test.ts`: sums ready intervals up to the start; pause excluded; a start before any ready interval is 0; first start wins; a start in the past (hands free) clips the open interval; no start → undefined
- [x] T019 [P] [US2] Tests in `apps/server/src/practice/liveSession.test.ts`: `startMs` is stored as `time_to_start` seconds with one decimal (data-model.md TimeToStartEntry.seconds), capped at the time since the last interviewer turn, omitted without `startMs`, and written to the file only when non-empty
- [x] T020 [P] [US2] Tests in `apps/server/src/practice` session view (reading a file with `time_to_start`) and `apps/server/src/routes/practice.test.ts` (400 for an out-of-range `startMs`)
- [x] T021 [P] [US2] Tests in `apps/server/src/trends/compute.test.ts` for `startTrend` (data-model.md StartTrend.averageSeconds, StartTrend.previousAverageSeconds, StartTrend.change; null without timed answers) and `apps/server/src/history/facts` starts (data-model.md SessionFact.starts)
- [x] T022 [P] [US2] Tests in `apps/web/src/voice/delivery.test.tsx`: `DeliveryCard` shows "Average time to start N s · longest M s (Question K)", also for typed-only sessions; nothing without entries or voice
- [x] T023 [P] [US2] Tests in `apps/web/src/history/TrendsPanel.test.tsx`: Time to start tile with its change; shown with the voice hint when delivery is null
- [x] T024 [P] [US2] Tests in `apps/web/src/practice/LiveSessionScreen.test.tsx`: the first typed character starts the clock and the send carries `startMs`; a push-to-talk press does too; the clock does not run while the interviewer voice speaks or the session is paused. Test in `apps/web/src/voice/VoicePanel.test.tsx`: in hands free, `onAnswerStart` gets the recording start plus the first word's offset, and nothing when nothing was heard
- [x] T025 [US2] Implement `apps/web/src/practice/startClock.ts` and the `useStartClock` hook
- [x] T026 [US2] Server: ready time and capped `time_to_start` in `apps/server/src/practice/liveSession.ts`; pass `startMs` through `apps/server/src/practice/service.ts` and `apps/server/src/routes/practice.ts`; write only when non-empty in `apps/server/src/practice/sessionFile.ts`; `timeToStart` in `apps/server/src/practice/sessionView.ts`
- [x] T027 [US2] `START_STEADY` in `packages/shared/src/change.ts`; `StartTrendSchema` and `TrendsView.start` (data-model.md Trends.StartTrendSchema) in `packages/shared/src/trendsApi.ts`; `starts` in `apps/server/src/history/facts.ts`; `startTrend` in `apps/server/src/trends/compute.ts`
- [x] T028 [US2] Web: `onAnswerStart` in `apps/web/src/voice/useVoiceAnswer.ts` and `VoicePanel.tsx`; clock wiring and `startMs` in `apps/web/src/practice/LiveSessionScreen.tsx`, `useLiveSession.ts`, `api.ts`
- [x] T029 [US2] `DeliveryCard`/`SessionDelivery` time-to-start line in `apps/web/src/voice/DeliveryPanel.tsx`; Time to start tile in `apps/web/src/history/TrendsPanel.tsx`

## Phase 6: User Story 3 - A clear answer shape panel (P2)

**Goal**: D-418, D-419. **Independent test**: send a voice answer, see the count and "Last voice answer".

- [x] T030 [P] [US3] Tests in `apps/web/src/practice/AnswerShapePanel.test.tsx`: "No answer yet for this question"; "Words for this question: N" counting sent + draft; "This answer (not sent yet)"; "Last voice answer · Question 2, follow-up"; "Time to start, last answer: 4.2 s"; STAR unchanged
- [x] T031 [US3] Implement the panel in `apps/web/src/practice/AnswerShapePanel.tsx` and its props from `apps/web/src/practice/LiveSessionScreen.tsx`

## Phase 7: Polish & cross-cutting

- [x] T032 E2E `e2e/voice.spec.ts`: no typed box in push to talk; the panel labels; switch to Typing for the second answer; `time_to_start:` in the file; the report's Delivery card shows the time-to-start line; the axe check stays
- [x] T033 [P] E2E `e2e/trends.spec.ts` (fixture session with `time_to_start` in `e2e/fixtures/library/`): the Time to start tile shows
- [x] T034 [P] Gate screenshots: update `e2e/screenshots/screens.ts` entries for the live voice review state (one input) and add a typed live state with the answer shape panel after a sent answer
- [x] T035 Docs: architecture session-file paragraph mentions `time_to_start`; `docs/decisions.md` entries for waivers
- [x] T036 Full check: `npm run test:all` green under 300 s, zero skips

## Dependencies

- Phase 2 blocks all stories. US4 is independent of US1-US3. US2 and US3 both touch
  `LiveSessionScreen.tsx` (do US1 → US2 → US3 in order there). Polish last.

## Parallel examples

- T001, T002 together; T004-T008 together; T018-T024 together.

## Implementation strategy

US4 first (the reliability fix), then US1 (smallest UI fix), US2 (largest), US3, then E2E and screenshots.
