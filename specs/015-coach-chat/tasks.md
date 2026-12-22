# Tasks: Coach chat

**Input**: Design documents from `specs/015-coach-chat/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

TDD (constitution II): in each phase the test tasks come first and must fail before the
implementation tasks. E2E tasks are headless Playwright specs.

## Phase 1: Setup

- [x] T001 Add the coach prompt files `prompts/coach/system.md`, `ask.md`, `check-in.md`, `debrief.md`, `prep.md`, `context.md` (variable `context`), `resume.md` (variables `transcript`, `message`) per contracts/files.md and research R3 (the `<plan-change>` format, the four change kinds, coach-not-script rule for prep)
- [x] T002 [P] Test then extend the fake provider conversation items with `{ text, fail }` and `{ cases: [{ when, reply }] }` (research R7) in `apps/server/src/ai/fake/provider.test.ts` and `apps/server/src/ai/fake/provider.ts`

## Phase 2: Foundational (shared schemas, plan seam)

- [x] T003 [P] Test then add shared coach schemas in `packages/shared/src/coach.test.ts` and `packages/shared/src/coach.ts`: `CoachMode` and labels, `CoachSources` (data-model.md CoachSources.plan, .roles, .sessions, .inbox), `defaultSources` (D-220), `CoachSubject`, `CoachChange`/`CoachProposalBlock` (data-model.md CoachChange.item, .week, .day, .title, .kind, .minutes, .layer, .category, .hours, .reason; CoachProposalBlock.summary, .changes), the conversation front matter schema (data-model.md Conversation file: mode, title, created, updated, sources, ai, session, question, proposals with id, message, summary, changes, state, problem, change, at), data-model.md Message.text (1-4,000 for sent messages), Message.who, Message.at, Message.stopped, `ConversationSummary`, `ConversationView`, `ProposalView`, `CoachHome`, `ContextSummary`, `CoachEvent`, request bodies; export from `packages/shared/src/index.ts`
- [x] T004 [P] Test then change `packages/shared/src/plan.ts` (data-model.md Plan additions: `PLAN_SOURCES` + `coach`; `WeekFile.extra_minutes` −2400…1200; `planFileProblem` week time ≥ 0) and add `PlanDiffViewSchema`/`CoachPreviewSchema` to `packages/shared/src/replan.ts`; tests in `packages/shared/src/plan.test.ts`, `replan.test.ts`
- [x] T005 [P] Change `apps/web/src/plan/PlanDiff.tsx` to accept a `PlanDiffView` (and a heading label), with a test in `apps/web/src/plan/PlanDiff.test.tsx`; source tag "Coach" for `coach` entries in What changed (`apps/web/src/plan/ChangesCard.tsx`)

## Phase 3: User Story 2 — proposals in the plan module (P1, needed by US1 cards)

**Goal**: coach changes become a checked, enforced proposal with a preview; Apply writes one `coach` line; Undo reverts.
**Independent test**: `apps/server/src/plan/coach.test.ts` and service tests with a fixture plan and fixed clock.

- [x] T006 [P] [US2] Unit tests for `checkChanges`/`proposalFromChanges` in `apps/server/src/plan/coach.test.ts`: drop, move (week/day, current-week day past → first day left), add (new id, layer/kind/category checks), hours (negative extra), unknown item, done item, past week, no usable change → invalid, missed earlier item dropped → skipped, enforcement (non-practice day moved, incoming mock over limit dropped, incoming over time dropped, coach's own existing items never dropped), warnings text
- [x] T007 [P] [US2] Unit test `trimIncoming` in `apps/server/src/plan/enforce.test.ts`
- [x] T008 [US2] Implement `trimIncoming` in `apps/server/src/plan/enforce.ts` and `apps/server/src/plan/coach.ts` (research R4, D-227)
- [x] T009 [US2] Service tests in `apps/server/src/plan/service.test.ts`: `proposalPreview` (ok with basis, invalid, no-plan, no write), `applyProposal` (one `coach` line with details and summary "Coach: …", returns change id, stale 409, no_change 409), undo of a coach line restores the plan and keeps hand-done marks
- [x] T010 [US2] Implement `writeProposal` shared by re-plan Apply and `proposalPreview`/`applyProposal` in `apps/server/src/plan/replan.ts`; `append` returns the id in `apps/server/src/plan/service.ts`; undo keeps done marks for `coach`; export types from `apps/server/src/plan/index.ts`; the coach reads `view()` and `catchUp()` directly (no `planContext()`, see contracts/api.md)

## Phase 4: User Story 1 — Ask with context toggles and streaming (P1) 🎯 MVP

**Goal**: chat in Ask mode with sources, summary, streaming, Stop, saved conversations.
**Independent test**: route tests with the fake provider; `e2e/coach.spec.ts`.

- [x] T011 [P] [US1] Unit tests for the stream filter and block parser in `apps/server/src/coach/block.test.ts` (marker split across pieces, partial tail held back, text after block kept, no block, bad JSON, schema failure, two blocks)
- [x] T012 [P] [US1] Unit tests for context sections in `apps/server/src/coach/context.test.ts`: each source's lines, budgets (research R2, D-225) with left-out counts, all off → "Only your messages are sent.", roles partly ticked, subject sections, total ≤ 24,000, summary line and parts
- [x] T013 [P] [US1] Unit tests for the conversation file in `apps/server/src/coach/conversationFile.test.ts`: render/parse round trip, `#` escaping, stopped marker, issues naming file and field, slug and id rules (D-229)
- [x] T014 [US1] Implement `apps/server/src/coach/block.ts`, `context.ts`, `conversationFile.ts`
- [x] T015 [US1] Implement `apps/server/src/coach/sources.ts` (reads plan, roles, history, feedback, inbox through their public interfaces) and `apps/server/src/coach/store.ts` (list/read/write/delete under `coach/`, queue, atomic write)
- [x] T016 [US1] Service tests with the fake provider in `apps/server/src/coach/service.test.ts`: start (file created, events conversation/text/done, provider got the context only on change, `coach/ask` prompt id, system = system + mode), send again (context unchanged not resent), sources all off (provider message has no plan/role/session/inbox text), busy 409, message limits, stop (partial saved stopped; empty stop saves nothing), mid-stream failure (partial discarded, failure in view, retry resends on a new conversation with the transcript), resume after a new service (replay via `coach/resume`), delete (busy refused), list newest first with issues, no library
- [x] T017 [US1] Implement `apps/server/src/coach/live.ts` and `apps/server/src/coach/service.ts`, `apps/server/src/coach/index.ts` (D-230)
- [x] T018 [US1] Route tests in `apps/server/src/routes/coach.test.ts` (in-process `app.request`: home, context, start NDJSON, messages, stop, retry, get, delete, validation) then implement `apps/server/src/routes/coach.ts` and wire in `apps/server/src/app.ts`
- [x] T019 [P] [US1] Web tests in `apps/web/src/coach/CoachScreen.test.tsx`: mode chips, sources toggles update the summary, the exact text behind "See exactly what is sent", the provider line, all off → "Only your messages are sent.", send streams the reply into the log, Stop, failure alert with Try again, conversation list open and delete, no library
- [x] T020 [US1] Implement `apps/web/src/coach/` (`api.ts`, `useCoachChat.ts`, `CoachScreen.tsx`, `ChatLog.tsx`, `Composer.tsx`, `ContextPanel.tsx`, `ConversationList.tsx`, `format.ts`, `index.ts`), styles in `apps/web/src/styles/base.css`; routes `/coach` and `/coach/:id` in `apps/web/src/App.tsx`; Coach built in `apps/web/src/shell/destinations.ts` (and its test)
- [x] T021 [US1] E2E `e2e/coach.spec.ts` (headless): Ask, all sources off, summary "Only your messages are sent.", send, reply shown, file under `coach/` in the library, reload, open from the list, continue (scripted case reply), delete; axe and 360 px; fake replies in `e2e/fixtures/ai-script.yaml`

## Phase 5: User Story 2 — proposal cards (P1)

- [x] T022 [US2] Service tests in `apps/server/src/coach/service.test.ts` for proposals: valid block → pending with preview, malformed → invalid note, no plan → no-plan, apply → applied with change id and plan written, stale apply → 409 and pending, dismiss, undo → undone, applied-then-undone derived from plan changes
- [x] T023 [US2] Implement `apps/server/src/coach/proposals.ts` and the apply/dismiss/undo routes in `apps/server/src/routes/coach.ts` (route tests in `apps/server/src/routes/coach.test.ts`)
- [x] T024 [P] [US2] Web tests for `apps/web/src/coach/ProposalCard.test.tsx`: preview via PlanDiff, Apply, Dismiss, Undo, stale alert, invalid note
- [x] T025 [US2] Implement `apps/web/src/coach/ProposalCard.tsx` and wire it into `ChatLog.tsx`

## Phase 6: User Story 3 — Debrief (P1)

- [x] T026 [US3] Tests: debrief subject in `context.test.ts` and `service.test.ts` (transcript and report sent; the session's role default; missing session), web subject select in `CoachScreen.test.tsx`, "Debrief with coach" link in `apps/web/src/feedback/FeedbackScreen.test.tsx`
- [x] T027 [US3] Implement the debrief subject (`sources.ts`, `context.ts`), the session picker in `CoachScreen.tsx`, and the link in `apps/web/src/feedback/ReportPanels.tsx`/`FeedbackScreen.tsx` replacing the M4 note
- [x] T028 [US3] E2E: append the debrief journey (report → Debrief with coach → send → proposal card → Apply → plan updated → Undo) as the last serial test of `e2e/plan.spec.ts`; scripted `coach/debrief` reply with a `<plan-change>` block in `e2e/fixtures/ai-script.yaml`

## Phase 7: User Story 4 — Check-in (P2)

- [x] T029 [US4] Tests: check-in context includes schedule state, reasons and option summaries (`context.test.ts`); `lastCheckIn` and `checkInDue` (`apps/server/src/today/view.test.ts`, `apps/server/src/routes/today.test.ts`); Today nudge and Ask the coach (`apps/web/src/today/TodayScreen.test.tsx`); Talk it through (`apps/web/src/plan/CatchUpScreen.test.tsx`); starter message from `from=catch-up` (`CoachScreen.test.tsx`)
- [x] T030 [US4] Implement check-in context, `lastCheckIn`, `TodayView.coach` (`packages/shared/src/picks.ts`, `apps/server/src/today/`), Today links, CatchUp link, starter message

## Phase 8: User Story 5 — Prep (P2)

- [x] T031 [US5] Tests: prep subject (question and earlier answers, none) in `context.test.ts`; "Prep with coach" in `apps/web/src/questionBank/QuestionDetailScreen.test.tsx`
- [x] T032 [US5] Implement the prep subject (`sources.ts` via `history.attempts`) and the link in `apps/web/src/questionBank/QuestionDetailScreen.tsx`

## Phase 9: User Stories 6, 7 — files and failures (P2)

Covered by T013, T016, T019, T021 (resume, delete, issues, failure, Try again). 

- [x] T033 [US6] Hand-edited invalid file listed with its issue and refused on open (422) — test in `service.test.ts`/`CoachScreen.test.tsx`, implement in `store.ts`/`ConversationList.tsx`

## Phase 10: Polish

- [x] T034 Gate screenshot: fixture conversation with a pending proposal in `e2e/fixtures/plan-library/coach/` and a shot in `e2e/screenshots/screens.ts`
- [x] T035 [P] Update `docs/architecture.md` (coach module paragraph), the Live coach hints label in `apps/web/src/practice/SetupForm.tsx` ("Coming later", D-224) and its test
- [ ] T036 Run `npm run test:all` (< 300 s, zero skipped)

## Dependencies

Phase 1-2 → Phase 3 (plan seam) → Phase 4 (MVP) → Phase 5 → Phases 6-9 (any order) → Phase 10.
Within a phase, test tasks precede implementation; [P] tasks touch different files.

## Parallel examples

- T002, T003, T004, T005 together. T006, T007 together. T011, T012, T013 together.

## Implementation strategy

MVP = Phases 1-4 (Ask with sources and streaming); then proposals (the M4 value), debrief, check-in,
prep, polish.

## Implementation notes

- Service behavior (T009, T016, T022, T026, T033) is tested end to end through the routes in
  `apps/server/src/routes/coach.test.ts` and `apps/server/src/plan/replan.test.ts` (fake provider,
  real files), plus `apps/server/src/coach/live.test.ts` (Stop, replay) and
  `apps/server/src/coach/service.test.ts` (a stopped reply saved or not).
- The web chat log is `apps/web/src/coach/Chat.tsx`; the composer lives in `CoachScreen.tsx`; the
  proposal card's tests are in `CoachScreen.test.tsx` (T019, T024).

## Phase 11: Convergence

- [x] T037 Check in `e2e/coach.spec.ts` that the Coach screen with a conversation does not scroll sideways at 360 px per FR-030 (partial)
- [x] T038 Test that a stopped reply is saved with its partial text marked stopped and a Stop with no text saves nothing, in `apps/server/src/coach/live.test.ts` or a service-level test, per FR-003 (partial)
