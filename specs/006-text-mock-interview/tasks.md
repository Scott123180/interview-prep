---
description: "Task list for 006-text-mock-interview"
---

# Tasks: Typed mock interview

**Input**: Design documents from `specs/006-text-mock-interview/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md,
contracts/files.md, contracts/ui.md

**Tests**: Required (constitution II, TDD). In every phase the test tasks come first and must
fail before the implementation task that follows them. Run only affected tests while working
(`npm run test:related -- <files>`, or the single Playwright spec). E2E specs are headless
Playwright against the fake provider. No test starts `claude` or `agy`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1–US5 from spec.md

---

## Phase 1: Setup

- [X] T001 [P] Seed `content/personas/{friendly-recruiter,hiring-manager,bar-raiser,staff-engineer}.md` (contracts/files.md personas; FR-030) and extend apps/server/src/content/seed.test.ts: four interviewer personas load with pushback low/medium/high/medium and no issues
- [X] T002 [P] Write the interviewer prompt files `prompts/interviewer/{system,open,answer,resume,step-follow-up-or-next,step-next,step-follow-up-or-close,step-close}.md` and `prompts/interviewer/types/{default,behavioral,people-management,open-ended}.md` (contracts/files.md prompts table; D-075 markers; FR-014, FR-015) and a test in apps/server/src/practice/interviewerPrompts.test.ts that every file loads with the 005 loader and declares exactly the variables in the table
- [X] T003 [P] Move apps/web/src/questionBank/Tabs.tsx (+ test) to apps/web/src/ui/Tabs.tsx and update imports (D-085)
- [X] T004 [P] Add `e2e/fixtures/ai-script.yaml` (conversation `interviewer/system`: greeting + question, `[[FOLLOW_UP]]` follow-up, `[[NEXT]]` next question, `[[END]]` closing) and pass `AI_FAKE_SCRIPT` in e2e/support/servers.ts

---

## Phase 2: Foundational (schemas, AI additions, pure practice logic, session files)

- [X] T005 [P] Tests in packages/shared/src/practiceApi.test.ts: PracticeSetup parses each source kind and length kind and rejects others (data-model.md PracticeSetup.type/.level/.persona/.pushback/.source/.length/.feedback; PracticeSource; SessionLength); `plannedQuestionCount` (15→2, 35→4, 45→5, 60→6, count n→n) and `timeLimitMs`; TurnRequest trims and bounds the answer (1..20 000); ScratchpadRequest bound 100 000; SessionView and TurnEvent parse samples (data-model.md SessionView fields, TurnEvent)
- [X] T006 Implement packages/shared/src/practiceApi.ts (data-model.md PracticeSetup.type/.level/.persona/.pushback/.source/.length/.feedback; PracticeSource.kind/.subcategory/.collection/.question; SessionLength.count/.minutes; TranscriptEntry.speaker/.kind/.question/.text; SessionView.id/.file/.setup/.labels/.ai/.status/.paused/.phase/.busy/.questionNumber/.questionCount/.followUpsAsked/.startedAt/.endedAt/.elapsedMs/.remainingMs/.transcript/.questions/.scratchpad/.failure; TurnRequest.answer; ScratchpadRequest.text), add the new codes `session_busy`, `session_ended`, `session_paused` to packages/shared/src/api.ts (`no_library` exists), export from index.ts
- [X] T007 [P] Tests in packages/shared/src/sessionFile.test.ts: SessionFrontMatterSchema accepts the contracts/files.md example and names the field for a bad `status`, `length` with both keys, `source` kind without its field, `questions` with a bad id (data-model.md SessionFrontMatter keys); `renderTranscript` → `parseTranscript` round trip for questions, follow-ups, multi-paragraph answers, closing, and text with lines starting `**You:**`, `## `, `\` (D-082); a malformed transcript names the line
- [X] T008 Implement packages/shared/src/sessionFile.ts (data-model.md SessionFrontMatter.id/.started/.ended/.status/.type/.level/.persona/.pushback/.feedback/.length/.source/.ai/.paused_ms/.questions; TranscriptEntry.speaker/.kind/.question/.text; contracts/files.md escaping)
- [X] T009 [P] Tests in apps/server/src/ai/runtime.test.ts and apps/server/src/ai/fake/provider.test.ts: `forJob(job).setting()` returns the configured provider, model and effort, and `fake` in test mode; the fake records `send` calls with the message; a `{ fail: timeout }` conversation item throws that AiFailure kind
- [X] T010 Implement `JobAi.setting()` in apps/server/src/ai/runtime.ts and the fake changes in apps/server/src/ai/fake/provider.ts (D-085)
- [X] T011 [P] Test in apps/server/src/routes/content.test.ts: GET /api/personas lists interviewer personas sorted by name (contracts/api.md)
- [X] T012 Implement GET /personas in apps/server/src/routes/content.ts; export `writableLibrary`, `writeFileAtomic`, `serialized` from apps/server/src/questionBank/index.ts
- [X] T013 [P] Tests in apps/server/src/practice/steps.test.ts: `nextStep` for follow-ups 0/1/2 × more questions / last question / time up (FR-014, D-083); `turnKind` for each step × marker (FOLLOW_UP, NEXT, END, none) per research R3
- [X] T014 Implement apps/server/src/practice/steps.ts
- [X] T015 [P] Tests in apps/server/src/practice/markers.test.ts: a marker split over pieces is stripped; text without a marker passes through after 16 characters or a non-marker start; leading whitespace after the marker trimmed; unknown `[[X]]` kept as text; marker reported (FR-019a)
- [X] T016 Implement apps/server/src/practice/markers.ts
- [X] T017 [P] Tests in apps/server/src/practice/selection.test.ts with a test content library: category with and without subcategory filters by level; random uses the whole category; collection restricted to the type's category; Never practiced via smart filter; one question; never practiced first then seeded shuffle; capped at the planned count; errors (`source` field) for no matches, unknown collection, unknown question, question of another category (research R6; FR-005)
- [X] T018 Implement apps/server/src/practice/selection.ts and apps/server/src/practice/errors.ts
- [X] T019 [P] Tests in apps/server/src/practice/interviewerPrompts.test.ts: the system prompt contains persona name, description, pushback, type guidance (type file, else default), level name and summary, question count; open/answer/step/resume messages contain the question, follow-up hints and transcript; the scratchpad is never a parameter (FR-015)
- [X] T020 Implement apps/server/src/practice/interviewerPrompts.ts
- [X] T021 [P] Tests in apps/server/src/practice/store.test.ts: folder id `<date>-<type>-<persona>` and `-2` when taken (FR-026); writes `session.md` atomically and serially; `readSessionFile` returns front matter + transcript or issues naming file and field (FR-029); scratchpad write/read; refuses without a library (`no_library`)
- [X] T022 Implement apps/server/src/practice/sessionFile.ts and apps/server/src/practice/store.ts (data-model.md SessionFrontMatter.id = folder name, .questions in asked order, .paused_ms; ScratchpadRequest.text bound)

**Checkpoint**: schemas, AI additions, pure practice logic and session files exist.

---

## Phase 3: User Story 1 + 2 - Run a typed mock, saved as it goes (P1) 🎯 MVP

**Goal**: Practice → Start → streamed interviewer → answers → follow-ups → closing, all in `session.md`.

**Independent Test**: one-question session with the fake script: greeting, follow-up, closing; file has every message.

- [X] T023 [P] [US1] Tests in apps/server/src/practice/channel.test.ts: pushed items are read in order; close ends iteration; items pushed before reading are kept
- [X] T024 [US1] Implement apps/server/src/practice/channel.ts
- [X] T025 [P] [US1][US2] Tests in apps/server/src/practice/liveSession.test.ts with a scripted interviewer and fake clock: opening turn streams text and records question 1 (id in `questions`, file rewritten); an answer is persisted before the reply starts; FOLLOW_UP keeps the question number; a third follow-up is refused by the step (moves on); last question → closing → phase done, status completed; time up → close step; busy refuses a second turn; turn completes and saves when the consumer stops reading (D-080); view fields (data-model.md SessionView)
- [X] T026 [US1][US2] Implement apps/server/src/practice/liveSession.ts (data-model.md state transitions; SessionView.phase/.status/.busy/.questionNumber/.questionCount/.followUpsAsked/.elapsedMs/.remainingMs/.failure; TranscriptEntry.kind/.question)
- [X] T027 [P] [US1] Tests in apps/server/src/routes/practice.test.ts via `app.request` with the fake AI: POST /sessions 201 + file exists; 422 field errors (type M7, persona, feedback after-each, no matching questions); 409 no library; POST /turns streams NDJSON `text…done`; 400 for answer in the wrong phase / empty / too long; 409 busy; GET /sessions/:id live and from file (contracts/api.md)
- [X] T028 [US1] Implement (data-model.md TurnRequest.answer 1..20 000 and phase rule; SessionView.status `interrupted` from file) apps/server/src/practice/service.ts, apps/server/src/practice/index.ts, apps/server/src/routes/practice.ts and wire them in apps/server/src/app.ts
- [X] T029 [P] [US2] Test in apps/server/src/questionBank/practice.test.ts (or routes test): after a session asks a question, the Never practiced collection no longer lists it (D-041)
- [X] T030 [P] [US1] Tests in apps/web/src/practice/setupForm.test.ts: defaults (first live type, senior_em or first level, first persona and its pushback, category source all, 35 min, end); prefill from `?question` and from a setup; options mark M7/M8 types unavailable (FR-002–FR-008)
- [X] T031 [P] [US1] Tests in apps/web/src/practice/ndjson.test.ts: lines split across chunks, trailing line without newline, empty lines ignored
- [X] T032 [US1] Implement apps/web/src/practice/setupForm.ts, ndjson.ts, api.ts
- [X] T033 [P] [US1] Tests in apps/web/src/practice/PracticeScreen.test.tsx with stubbed fetch: opens on All options with tabs; Coach's pick placeholder; groups with legends and unavailable options with their milestone; pushback follows persona; source selects; what-leaves-the-machine note; Start posts the setup and navigates to /live/:id; an API refusal shows in the alert; no personas → empty-state message and Start disabled (contracts/ui.md /practice; FR-001–FR-010)
- [X] T034 [US1] Implement apps/web/src/practice/PracticeScreen.tsx, SetupForm.tsx, ChoiceGroup.tsx
- [X] T035 [P] [US1] Tests in apps/web/src/practice/LiveSessionScreen.test.tsx with stubbed fetch streams: no app navigation; header type · persona, Question N of M, countdown/elapsed; opening turn starts automatically and streams; Send answer and Ctrl+Enter send; box disabled while replying; follow-up keeps the number; done shows "Interview complete" and "See your session"; reload restores (GET) and polls while busy; mic disabled; a completed interviewer turn is announced in the status region (contracts/ui.md /live; FR-012–FR-017, FR-024)
- [X] T036 [US1] Implement apps/web/src/practice/useLiveSession.ts, LiveSessionScreen.tsx, SessionHeader.tsx, Conversation.tsx, AnswerBox.tsx; routes in apps/web/src/App.tsx (/practice, /live/:id outside AppLayout, /feedback/:id); Practice destination built in apps/web/src/shell/destinations.ts (+ tests); styles in apps/web/src/styles/base.css
- [X] T037 [US1][US2] E2E journey in e2e/practice.spec.ts: Practice → Behavioral, Conflict, 1 question → Start → streamed question → answer → follow-up → answer → closing → See your session → session.md exists with the question id and transcript; axe on /live (no serious violations)

**Checkpoint**: the MVP works end to end.

---

## Phase 4: User Story 3 - Practice one question from its detail page (P2)

- [X] T038 [P] [US3] Tests in apps/web/src/questionBank/QuestionDetailScreen.test.tsx: behavioral question → "Practice this question" link to /practice?question=id; coding question → disabled with "Coming in M7"; no "Coming in M2" practice badge (FR-011)
- [X] T039 [US3] Implement the link in apps/web/src/questionBank/QuestionDetailScreen.tsx
- [X] T040 [US3] E2E journey in e2e/practice.spec.ts: question detail → Practice this question → prefilled source → Start → the question streams → End interview → session.md lists that id

---

## Phase 5: User Story 4 - Pause, end early, scratchpad, answer shape, session page (P2)

- [X] T041 [P] [US4] Tests in apps/server/src/practice/liveSession.test.ts: pause stops the clock (paused_ms), refuses turns while paused, refused while busy; resume continues; end records `ended`, status ended-early (completed after closing), closes the conversation, drops a running turn's text; scratchpad saved and never in any `send` (SC-005); route tests for pause/resume/end/scratchpad (contracts/api.md)
- [X] T042 [US4] Implement pause, resume, end and scratchpad in apps/server/src/practice/liveSession.ts, service.ts, routes/practice.ts
- [X] T043 [P] [US4] Tests in apps/web/src/practice/answerShape.test.ts: each cue family marks its letter; case-insensitive; word-start matching; empty text marks nothing (research R7; FR-018)
- [X] T044 [US4] Implement apps/web/src/practice/answerShape.ts
- [X] T045 [P] [US4] Tests in LiveSessionScreen.test.tsx: Pause/Resume toggles and disables the box; End asks to confirm and navigates to /feedback/:id; Answer shape marks S/T/A/R for behavioral, word count, resets on a new question, hidden for open-ended; scratchpad saves after typing stops (fake timers) with "Saved" (FR-018–FR-021)
- [X] T046 [US4] Implement apps/web/src/practice/AnswerShapePanel.tsx, ScratchpadPanel.tsx and pause/end in the live screen
- [X] T047 [P] [US4] Tests in apps/web/src/practice/SessionSavedScreen.test.tsx: facts, file path, report placeholder, Back to Practice, Practice again carries the setup (FR-025)
- [X] T048 [US4] Implement apps/web/src/practice/SessionSavedScreen.tsx

---

## Phase 6: User Story 5 - AI failures are plain and recoverable (P2)

- [X] T049 [P] [US5] Tests in apps/server/src/practice/liveSession.test.ts: a failing turn emits `failure` with the 005 message, keeps the answer once, closes the conversation; Try again with no completed turn resends the opening; with completed turns sends `resume` with the transcript; succeeds and continues; route streams `failure` (FR-022, D-081)
- [X] T050 [US5] Implement failure handling and retry in apps/server/src/practice/liveSession.ts
- [X] T051 [P] [US5] Tests in LiveSessionScreen.test.tsx: partial text removed on failure, alert with message and Try again; Try again posts an empty turn and shows the reply; interrupted session shows its notice
- [X] T052 [US5] Implement failure UI in apps/web/src/practice/LiveSessionScreen.tsx / useLiveSession.ts

---

## Phase 7: Polish

- [X] T053 [P] /practice is covered by e2e/a11y.spec.ts through the destinations list (now built); the live screen gets an axe check in e2e/practice.spec.ts; screenshots sub-screen list stays valid
- [X] T054 [P] Update docs/architecture.md (practice module, session file format, NDJSON turns)
- [X] T055 Run `npm run test:all`: green, zero skipped, under 300 s

## Phase 8: Convergence

- [X] T056 Show a "Settings" link next to a `no_library` refusal of Start interview (apps/web/src/practice/SetupForm.tsx, test first in PracticeScreen.test.tsx) per Edge case "No library folder configured" (partial)
- [X] T057 Bring `Live`, `AnswerBox`, `ScratchpadPanel`, `fileView`, `createSessionStore` and `createInterviewerPrompts` to 30 lines or fewer, or record the closures in plan.md Complexity Tracking, per Constitution (function length) (contradicts)
