# Tasks: Live feedback and coach hints (029)

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/ in `specs/029-live-feedback-and-hints/`
**Tests**: required (constitution II, TDD): test tasks come first in each phase. E2E is headless Playwright with the fake provider.

## Phase 1: Setup

- [X] T001 [P] Add prompt files `prompts/grader/answer-note-system.md`, `prompts/grader/answer-note.md` (variables: type_name, level_name, rubric, question, transcript, answer_number) and `prompts/coach/live-hint.md` (variables: type_name, level_name, question, interviewer, answers, draft, stories, rehearsal)

## Phase 2: Foundational (shared schemas)

- [X] T002 Write failing tests in `packages/shared/src/liveFeedback.test.ts` and `packages/shared/src/practiceApi.test.ts` / `packages/shared/src/sessionFile.test.ts`: `FeedbackTiming` accepts `hints`; `allowsLiveFeedback` and `liveFeedbackUnavailable` per type; `AnswerNoteSchema` (data-model.md AnswerNote.score, AnswerNote.text max 300), `CoachHintSchema` (CoachHint.text max 600, CoachHint.story nullable), file shapes round trip through `answer_notes` / `coach_hints` front matter (default `[]`), request schemas (`CoachHintRequestSchema.draft` max 20,000; `AnswerNoteRequestSchema.answer` ≥ 1); `answerNumberOf` (nth candidate entry) and `hintsFor(question)`
- [X] T003 Implement them in `packages/shared/src/liveFeedback.ts` (new), `packages/shared/src/practiceApi.ts` (FeedbackTiming, SessionView.answerNotes, SessionView.coachHints), `packages/shared/src/sessionFile.ts` (front matter `answer_notes`, `coach_hints`), `packages/shared/src/api.ts` (codes `hint_refused`, `note_refused`), `packages/shared/src/index.ts`

## Phase 3: User Story 4 - Which kinds offer which timing (P3, but foundational for the others)

**Goal**: the setup and the server allow the new timings only for conversation interviews.
**Independent test**: system design with `after-each` is refused naming `feedback`; behavioral with `hints` starts.

- [X] T004 [P] [US4] Failing tests in `apps/server/src/practice/check.test.ts` (or `apps/server/src/routes/practice.test.ts`): `after-each` and `hints` accepted for behavioral/people-management/open-ended, refused (422, field `feedback`) for system design and coding; the session file records `feedback: hints`
- [X] T005 [P] [US4] Failing tests in `apps/web/src/practice/setupForm.test.ts` and `apps/web/src/practice/PracticeScreen.test.tsx`: Feedback choices enabled for behavioral, disabled with reasons for system design, coding and full loop; switching type resets to "At the end"; the chosen timing is sent with Start; privacy line mentions the Coach job, and the Grader job for after-each
- [X] T006 [US4] Implement the refusal in `apps/server/src/practice/service.ts` (`resolveSetup`)
- [X] T007 [US4] Implement `feedbackFor` in `apps/web/src/practice/setupForm.ts` and the Feedback choices and privacy text in `apps/web/src/practice/SetupForm.tsx`

## Phase 4: User Story 2 - Ask the coach for a hint (P1)

**Goal**: a hint on request in the Coach panel, saved and refused per the rules.
**Independent test**: a behavioral session waiting for an answer gets a hint with a suggested story; a paused one is refused.

- [X] T008 [P] [US2] Failing tests in `apps/server/src/practice/coachHints.test.ts`: the `coach/live-hint` prompt holds the question, latest interviewer words, answers so far, draft (cut to 4,000), stories (title, competencies, result; drafts left out; at most 40) or only the rehearsed story; the text is cut to 600 at a word boundary; a story id not listed is dropped, `""` means none
- [X] T009 [P] [US2] Failing tests in `apps/server/src/practice/liveSession.test.ts`: `hintContext` refuses during small talk, while paused, while the interviewer replies, after the end, at 3 hints for the question; `addHint` saves `coach_hints` (data-model.md CoachHint file shape) and the view's `coachHints`; `addNote` replaces a note for the same answer and saves after the session ended; old files without the keys read back with empty lists (`apps/server/src/practice/sessionView.ts`)
- [X] T010 [US2] Failing route tests in `apps/server/src/routes/practiceHints.test.ts`: `POST /api/sessions/:id/coach-hints` returns the hint and the session; 409 `hint_refused` for a design session; 409 `busy` for a second request while one runs; 409 `no_more_hints`; 502 `ai_failed` records nothing; the hint never enters the transcript or the interviewer conversation
- [X] T011 [US2] Implement `apps/server/src/practice/coachHints.ts` (new)
- [X] T012 [US2] Implement `hintContext`, `addHint`, `addNote`, front matter and view in `apps/server/src/practice/liveSession.ts`; file read-back in `apps/server/src/practice/sessionView.ts`; 502 in `apps/server/src/practice/errors.ts`
- [X] T013 [US2] Implement `coachHint` and `saveAnswerNote` in `apps/server/src/practice/service.ts` and the route in `apps/server/src/routes/practice.ts`
- [X] T014 [P] [US2] Failing tests in `apps/web/src/practice/CoachPanel.test.tsx`: the button asks for a hint with the draft; busy text; the hint shows with question, time, "Your story bank suggests: <title>"; failure shown, button still available; disabled with the reason during small talk, while paused, while the interviewer replies; "No more hints for this question" at 3; hints are not in the conversation log; the privacy line and "Hints are noted in the feedback report." are shown (FR-004); in `apps/web/src/practice/LiveSessionScreen.test.tsx`, an answer typed after asking for a hint still carries its time to start (FR-020)
- [X] T015 [US2] Implement `apps/web/src/practice/CoachPanel.tsx` (new), `requestCoachHint` in `apps/web/src/practice/api.ts`, and the panel in `apps/web/src/practice/LiveSessionScreen.tsx` (draft = typed draft or voice review text)

## Phase 5: User Story 3 - Live coach hints (P2)

**Goal**: one automatic hint per question with the `hints` timing.
**Independent test**: a `hints` session requests a hint by itself when question 1 is asked, and not for a follow-up or after a reload.

- [X] T016 [P] [US3] Failing server tests (in `apps/server/src/routes/practiceHints.test.ts`): `auto: true` refused (422 field `feedback`) without the `hints` timing; a second automatic hint for the question returns `hint: null`; the automatic hint counts toward the 3
- [X] T017 [P] [US3] Failing tests in `apps/web/src/practice/CoachPanel.test.tsx`: with `hints` the panel requests `auto` once when a question is asked; not for a follow-up, small talk, or a question that already has its automatic hint; the "Offered automatically" tag
- [X] T018 [US3] Implement automatic dedupe in `apps/server/src/practice/service.ts` and `useCoachHints` automatic request in `apps/web/src/practice/CoachPanel.tsx`

## Phase 6: User Story 1 - A note after each answer (P1)

**Goal**: a graded note per interview answer, shown beside the conversation and saved.
**Independent test**: an after-each session's first answer gets a note; small-talk replies get none.

- [X] T019 [P] [US1] Failing tests in `apps/server/src/feedback/answerNotes.test.ts`: the `grader/answer-note` prompt holds the rubric, level and the question's transcript up to that answer only; the note is saved through `saveAnswerNote` with the answer and question numbers; text cut to 300; one retry on an unusable answer then failure; concurrent requests share one grader call; a saved note returns without a call; a pending note does not hold up the next interviewer turn (FR-008); refused (`note_refused`) without `after-each`, for a missing answer, for a small-talk reply, for an ended session
- [X] T020 [US1] Failing route tests in `apps/server/src/routes/feedback.test.ts` (or a new `answerNotes.test.ts`): `POST /api/sessions/:id/answer-notes` → `{ note, session }` with `session.answerNotes`; 502 `ai_failed` saves nothing; the end-of-session grade request is identical with and without notes and hints (FR-022, SC-004)
- [X] T021 [US1] Implement `apps/server/src/feedback/answerNotes.ts` (new), `note` in `apps/server/src/feedback/service.ts`, the route in `apps/server/src/routes/feedback.ts`
- [X] T022 [P] [US1] Failing tests in `apps/web/src/practice/AnswerNotesPanel.test.tsx`: shown only for `after-each`; requests a note for each interview answer without one, once; none for small-talk replies or when the session has ended; waiting line "Grading answer N…"; note "Question N · S/5" newest first; failure with Try again re-requests
- [X] T023 [US1] Implement `apps/web/src/practice/AnswerNotesPanel.tsx` (new), `requestAnswerNote` in `apps/web/src/practice/api.ts`, and the panel in `apps/web/src/practice/LiveSessionScreen.tsx`

## Phase 7: Report (US1 + US2)

- [X] T024 [P] Failing tests in `apps/web/src/feedback/QuestionReview.test.tsx` and `apps/web/src/feedback/FeedbackScreen.test.tsx`: "Notes during the interview" and "Coach hints used" per question; "Coach hints used: N" in the report facts; nothing shown without them
- [X] T025 Implement them in `apps/web/src/feedback/QuestionReview.tsx` and `apps/web/src/feedback/SessionFacts.tsx`

## Phase 8: Polish and cross-cutting

- [X] T026 E2E journey in `e2e/practice.spec.ts`: a 1-question behavioral mock with "After each answer": the note for answer 1 shows in Answer notes; "Ask the coach for a hint" shows a hint with the story title in the Coach panel and not in the conversation; ending shows both in the Q1 review; axe check of the live screen. Fake replies in `e2e/fixtures/ai-script.yaml` (`grader/answer-note`, `coach/live-hint`)
- [X] T027 Gate screenshots in `e2e/screenshots/screens.ts`: `live-answer-note` (the note in Answer notes) and `live-coach-hint` (the hint in the Coach panel, `hints` timing)
- [X] T028 Architecture paragraph "Live feedback and coach hints (feature 029)" in `docs/architecture.md`; CSS for the new panels in `apps/web/src/styles/` (360 px)
- [X] T029 Run `npm run test:all` (< 300 s, zero skips)
