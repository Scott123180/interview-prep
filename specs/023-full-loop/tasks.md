# Tasks: Full loop

**Input**: Design documents from `specs/023-full-loop/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

TDD (constitution II): in every phase the test tasks come first and must fail before the code
that makes them pass. E2E is one headless Playwright spec.

## Phase 1: Setup

- [X] T001 Confirm the branch `023-full-loop` and a green baseline of the files touched: `npx vitest run apps/server/src/practice apps/web/src/practice packages/shared/src/practiceApi.test.ts`

## Phase 2: Foundational (blocking)

- [X] T002 [P] Write tests for the loop schemas: `LoopLinkSchema` (data-model.md LoopLink.id, LoopLink.round, LoopLink.of; round ≤ of), `LoopRequestSchema` (data-model.md LoopRequest.level, LoopRequest.length, LoopRequest.answerBy, LoopRequest.interviewerVoice, LoopRequest.role, LoopRequest.rounds: 1-8, type not `full-loop`), `LoopFileSchema` (data-model.md LoopFile.id, LoopFile.created, LoopFile.role, LoopFile.level, LoopFile.length, LoopFile.answer_by, LoopFile.interviewer_voice, LoopFile.rounds) and `LoopViewSchema` in packages/shared/src/loops.test.ts
- [X] T003 [P] Write tests for `roundLength` (questions → base minutes for design and coding, unchanged otherwise) and `loopDebrief` (lower median, strong-no cap at lean-no, strongest/weakest by score with ties to the earlier round, unscored rounds skipped, null unless every round has a report; research R6) in packages/shared/src/loops.test.ts
- [X] T004 Implement `FULL_LOOP`, `LOOP_MAX_ROUNDS` (8), `LoopLinkSchema` (data-model.md LoopLink.id, LoopLink.round, LoopLink.of), `LoopRequestSchema` (data-model.md LoopRequest.level, LoopRequest.length, LoopRequest.answerBy, LoopRequest.interviewerVoice, LoopRequest.role, LoopRequest.rounds), `LoopFileSchema` (data-model.md LoopFile.id, LoopFile.created, LoopFile.role, LoopFile.level, LoopFile.length, LoopFile.answer_by, LoopFile.interviewer_voice, LoopFile.rounds), `LoopViewSchema` and parts, `roundLength`, `loopDebrief` (data-model.md LoopDebrief.signal, LoopDebrief.strongest, LoopDebrief.weakest) in packages/shared/src/loops.ts; export `FileLengthSchema` from packages/shared/src/sessionFile.ts; export from packages/shared/src/index.ts
- [X] T005 Add optional `loop: LoopLinkSchema` to `PracticeSetupSchema` in packages/shared/src/practiceApi.ts and to `SessionFrontMatterSchema` in packages/shared/src/sessionFile.ts, with a session file test parsing it in packages/shared/src/sessionFile.test.ts
- [X] T006 Replace the web `lengthForType` body with shared `roundLength` in apps/web/src/practice/setupForm.ts (same behavior; existing tests stay green)
- [X] T007 Write a live session test: a setup with `loop` writes `loop:` into session.md and the file view reads it back as `setup.loop` in apps/server/src/practice/liveSession.test.ts
- [X] T008 Write `loop` into the front matter in apps/server/src/practice/liveSession.ts and read it in `setupOf` in apps/server/src/practice/sessionView.ts
- [X] T009 Write tests for `practice.check(setup)` (passes for a valid setup without creating a folder; refuses an unavailable type, a persona of another role, no questions, a coding problem without tests) in apps/server/src/practice/check.test.ts
- [X] T010 Extract the preparation of `create` into one helper and add `check(setup)` in apps/server/src/practice/service.ts
- [X] T011 Write a route test: `POST /api/sessions` with `loop` answers 422 field `loop` in apps/server/src/routes/practice.test.ts, and refuse it in apps/server/src/routes/practice.ts
- [X] T012 Write facts tests for `signal` (the report's signal, null without a readable report) and `loop` (null for single sessions) in apps/server/src/history/facts.test.ts
- [X] T013 Add `signal` and `loop` to `SessionFact` (data-model.md LoopLink) in apps/server/src/history/facts.ts and update every SessionFact builder in tests and helpers (apps/server/src/plan/testing.ts and others)

**Checkpoint**: sessions can carry a loop link; rounds can be checked without starting.

## Phase 3: User Story 1 - Plan and start a loop for a role (P1) MVP

**Goal**: Full loop in Practice lists the role's rounds, editable, and Start loop starts round 1.
**Independent test**: a role with four upcoming rounds → listed with types, Start loop → round 1 live with "Loop round 1 of N".

- [X] T014a [P] [US1] Write a scale schema test for the optional `loop` list (1-8 rounds) in packages/shared/src/content.test.ts, a seed test that the built-in EM and IC loops name existing categories and interviewer personas in apps/server/src/content/seedLoops.test.ts, and `standardLoopRounds` tests (unknown type left out, unknown persona → general default) in packages/shared/src/loops.test.ts
- [X] T014 [P] [US1] Write tests for `roleLoopRounds` (upcoming order, type from name with available types only, Lunch left out, persona by name else the role's research persona else the general default, only personas allowed for the role, cut at 8 with `extra`; research R2) in packages/shared/src/loops.test.ts
- [X] T015 [P] [US1] Write loop file tests (write then read round trip; invalid file names `loops/<id>.yaml` and the field; ids `<date>-<slug>-loop`, `-2` when taken) in apps/server/src/loops/file.test.ts
- [X] T016 [P] [US1] Write loop service tests with the fake provider and a temp library: create checks every round and refuses naming "Round N (<name>)" with nothing saved; create saves the file and starts round 1 with `setup.loop` {id, 1, of}, the round's persona pushback, `roundLength`, and `role: { slug, round }` when the role has that round, else `{ slug }` (research R5); the loop file holds round 1's session id in apps/server/src/loops/service.test.ts
- [X] T017 [P] [US1] Write route tests for `POST /api/loops` (201 with loop and session; 422 malformed body; 422 a failing round) and `GET /api/loops/:id` (200; 404 unknown) in apps/server/src/routes/loops.test.ts
- [X] T018 [P] [US1] Write component tests: Full loop is available; choosing it sets 45 min and shows the Rounds section instead of Interviewer, Pushback and Questions from; a role lists its rounds with Type and Interviewer selects; "Leave out" and picking a type update the count; every round left out disables Start loop with the hint; Start loop posts the request and navigates to /live/:id; a refusal shows the message; a role without upcoming rounds shows the standard-loop note with the role link; choosing a role keeps Full loop in apps/web/src/practice/LoopRounds.test.tsx
- [X] T019 [US1] Implement `roleLoopRounds` (data-model.md PlannedRound.name, PlannedRound.type, PlannedRound.persona) and `standardLoopRounds` in packages/shared/src/loops.ts; add `loop` to `TrackDefinitionSchema` (data-model.md StandardLoopRound.name, StandardLoopRound.type, StandardLoopRound.persona) in packages/shared/src/content.ts and seed the EM and IC loops (contracts/files.md) in content/scale.yaml (the role fallback, FR-006, needs them)
- [X] T020 [US1] Implement the loop file module (allocate, read, write atomically through one queue) in apps/server/src/loops/file.ts
- [X] T021 [US1] Implement `loopView` (data-model.md LoopView.id, LoopView.file, LoopView.createdAt, LoopView.title, LoopView.role, LoopView.level, LoopView.rounds, LoopView.next, LoopView.running, LoopView.finished, LoopView.debrief; LoopRoundView.number, LoopRoundView.name, LoopRoundView.type, LoopRoundView.persona, LoopRoundView.session, LoopRoundView.status, LoopRoundView.report, LoopRoundView.minutes) in apps/server/src/loops/view.ts with tests in apps/server/src/loops/view.test.ts
- [X] T022 [US1] Implement `createLoopService({ content, practice, history, roles, now })` with `create` and `get` in apps/server/src/loops/service.ts and the public apps/server/src/loops/index.ts
- [X] T023 [US1] Add apps/server/src/routes/loops.ts (`POST /loops`, `GET /loops/:id`) and wire the service after history in apps/server/src/app.ts
- [X] T024 [US1] Make Full loop available in `typeOptions` and default 45 min when it is chosen (D-381) in apps/web/src/practice/setupForm.ts; keep the type on Full loop when a role is applied in apps/web/src/practice/rolePrefill.ts (with a test in apps/web/src/practice/rolePrefill.test.ts)
- [X] T025 [US1] Add `createLoop`, `getLoop`, `startNextRound` in apps/web/src/practice/api.ts
- [X] T026 [US1] Implement the Rounds section (`LoopRounds.tsx`, the plan state hook) and the loop mode of the form (Start loop, hidden Round select) in apps/web/src/practice/LoopRounds.tsx and apps/web/src/practice/SetupForm.tsx
- [X] T027 [US1] Show "Loop round N of M" in the live header (prefixing the question or phase tag) with a test in apps/web/src/practice/SessionHeader.tsx and apps/web/src/practice/LiveSessionScreen.test.tsx

**Checkpoint**: a role loop can be planned and started.

## Phase 4: User Story 2 - Run the rounds back to back (P1)

**Goal**: a finished round offers the next one first.
**Independent test**: a two-round loop: end round 1, Start round 2, end it, reach the loop report.

- [X] T028 [P] [US2] Write service tests for `next` (starts the first round without a valid session with `loop.round` set and records its id; 409 `round_running` while a round is active; 409 `loop_finished`; a deleted session's round runs again (research R9); an interrupted round counts as ended so the next can start; a closed role refuses 422) in apps/server/src/loops/service.test.ts and a route test for `POST /api/loops/:id/next` in apps/server/src/routes/loops.test.ts
- [X] T029 [P] [US2] Write LoopEnding tests: "Round N of M done." with "Start round N+1: <name>" primary, Loop overview and this round's feedback links; pressing it posts next and navigates; the last round shows "Loop complete." and "See the loop report"; a refusal shows role=alert; End on a loop round keeps the screen in apps/web/src/practice/LoopEnding.test.tsx and apps/web/src/practice/LiveSessionScreen.test.tsx
- [X] T030 [US2] Implement `next` (one queue per loop file) in apps/server/src/loops/service.ts and the route in apps/server/src/routes/loops.ts
- [X] T031 [US2] Implement apps/web/src/practice/LoopEnding.tsx and use it in apps/web/src/practice/LiveSessionScreen.tsx (End on a loop round does not navigate)

## Phase 5: User Story 3 - Loop report and debrief (P2)

**Goal**: the loop page shows rounds, grades them in turn and gives the debrief.
**Independent test**: a finished two-round loop, ungraded → Grade the loop → both graded → debrief.

- [X] T032 [P] [US3] Write LoopScreen tests: title and created line; round rows with status text, signal and score, Feedback and Session links; primary action per state (Rejoin, Start round N, Grade the loop, none); grading in turn with "Grading round N of M: <name>…"; a failure stops with Try again; the debrief card; unknown loop message in apps/web/src/loops/LoopScreen.test.tsx
- [X] T033 [US3] Implement apps/web/src/loops/useGradeLoop.ts (007's grade stream per round, in order) and apps/web/src/loops/LoopScreen.tsx with apps/web/src/loops/index.ts, and the `/loops/:id` route in apps/web/src/App.tsx
- [X] T034 [US3] Add loop page styles (round list, debrief card, 360 px stacking) in apps/web/src/styles/base.css

## Phase 6: User Story 4 - A standard loop at a generic level (P2)

**Goal**: General practice offers the track's standard loop from the scale.
**Independent test**: General with an IC level → IC loop; EM level → EM loop; no loop in the scale → note and Start disabled.

- [X] T036 [P] [US4] Write component tests for General (IC loop, EM loop on switching level, no loop in the scale → note and Start disabled) in apps/web/src/practice/LoopRounds.test.tsx
- [X] T037 [US4] Use the track's standard loop for General (re-planned when the level's track changes) in apps/web/src/practice/LoopRounds.tsx

## Phase 7: User Story 5 - Loops in History, readiness and the role page (P3)

**Goal**: loop rounds are labelled in History; readiness counts them; the role links to the loop.
**Independent test**: History shows "Loop round N of M"; readiness of the role round counts the graded round; Prep tab link opens Full loop.

- [X] T038 [P] [US5] Write tests: History entries carry `loop` (apps/server/src/history/entries.test.ts); readiness for a role round counts a graded loop round fact (apps/server/src/plan/readiness.test.ts); SessionList shows the "Loop round N of M" link and SessionScreen the "Part of a full loop" link (apps/web/src/history/HistoryScreen.test.tsx, apps/web/src/history/SessionScreen.test.tsx); the rounds card shows "Practice the full loop" with `/practice?role=<slug>&type=full-loop` (apps/web/src/roles/PrepPanel.test.tsx); `?type=full-loop` opens All options on Full loop (apps/web/src/practice/PracticeScreen.test.tsx)
- [X] T039 [US5] Add `loop` to `HistoryEntrySchema` in packages/shared/src/historyApi.ts and `toEntry` in apps/server/src/history/entries.ts
- [X] T040 [US5] Show the loop link in apps/web/src/history/SessionList.tsx and apps/web/src/history/SessionScreen.tsx
- [X] T041 [US5] Add "Practice the full loop" in apps/web/src/roles/RoundsCard.tsx

## Phase 8: Polish & cross-cutting

- [X] T042 Write the headless journey e2e/full-loop.spec.ts (research R12): General EM loop reduced to two rounds, round 1 → panel → round 2 → loop report → Grade the loop → debrief; History shows the loop label; axe check on the loop page and the form at 360 px
- [X] T043 Add a gate screenshot entry for the loop page (and the Full loop form) in e2e/screenshots/screens.ts
- [X] T044 Update docs/architecture.md (feature 023 as built, the `loops/` folder)
- [X] T045 Run `npm run test:all` (green, zero skipped, < 300 s) and record the duration in docs/decisions.md

## Dependencies

- Phase 2 blocks everything. US1 (Phase 3) blocks US2, US3 and US4 (they reuse the service, view and form). US5 depends only on Phase 2 and T039 for History; its role link can go in any time.
- Within a phase: tests ([P]) first, then shared code, then server, then web.

## Parallel examples

- Phase 2: T002, T003 together; T007, T009, T012 together after T004-T005.
- US1: T014, T015, T016, T017, T018 together; then T019-T023 (server) alongside T024-T027 (web).
- US3 and US4 can run in parallel after US1.

## Implementation strategy

MVP = Phases 1-4 (plan, start and chain rounds for a role). Then the loop report (US3), the
standard loop (US4), and the links (US5). Each phase ends green on `npm run test:changed`.

## Phase 9: Convergence

- [X] T046 Show "This loop cannot be read" with the file and field message for an invalid loop file (422), keeping "Loop not found" for an unknown loop (404), in apps/web/src/loops/LoopScreen.tsx with a test in LoopScreen.test.tsx per spec Edge Cases (partial)
