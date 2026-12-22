---
description: "Task list for feature 013-today-and-picks"
---

# Tasks: Today and the coach's pick

**Input**: Design documents from `specs/013-today-and-picks/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: TDD is mandatory (constitution II): in every phase the test tasks come first and must
fail before the implementation tasks that follow. E2E is headless Playwright, added to the
existing plan journey (research R8).

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Add the prompt files `prompts/coach/picks-system.md` and `prompts/coach/picks.md` (job `coach`, variables `today`, `candidates`; contracts/files.md); their rendering is tested in T012

## Phase 2: Foundational (shared schemas, facts, prefill rule)

- [X] T002 [P] Write failing tests in `packages/shared/src/picks.test.ts` for `PicksFileSchema` (data-model.md Picks file: day, not_today default [], optional generated_at, basis 16 hex, wording, ai, failure ≤ 300, picks ≤ 3 with reasons 1-3 of ≤ 160) with field paths, and that `PicksViewSchema` and `TodayViewSchema` parse full examples (data-model.md API objects PickView, PicksView, TodayView, TodayPlan, TodayItem, UpcomingRound, LastSession, NotTodayInput, RefreshInput)
- [X] T003 [P] Write failing tests in `packages/shared/src/planApi.test.ts` for `weakestReadiness` (concern order needs-work, almost, not-measured, on-track; empty → null) and in `packages/shared/src/practiceLinks.test.ts` for `practiceParams` (foundation item → question or type only; role item → role, round (empty when none), then question or type; inactive role → no role; nothing without question or category)
- [X] T004 Implement `packages/shared/src/picks.ts` (data-model.md Constants PICK_SOURCES, PICK_BASE, PICK_LIMITS, WORDINGS; Picks file day, not_today, generated_at, basis, wording, ai, failure, picks; API objects PickView, PicksView, NotTodayInput, RefreshInput, TodayView, TodayPlan, TodayItem, UpcomingRound, LastSession), `weakestReadiness` + `READINESS_CONCERN` in `planApi.ts`, `practiceLinks.ts`; re-export from `packages/shared/src/index.ts`; make `apps/web/src/plan/links.ts` use `practiceParams` (its tests stay green)
- [X] T005 Write a failing test in `apps/server/src/history/facts.test.ts` that `factsOf` gives `dimensions` (id, name, score) from a ready report and [] without one, then implement it in `apps/server/src/history/facts.ts` (research R1)

**Checkpoint**: shared contracts in place; `npm run test:changed` green.

## Phase 3: User Story 1 + 2 - The pick, its reasons and the cache (P1)

**Goal**: deterministic candidates and scores, one coach call, saved file, template fallback, Not today. **Independent test**: fake coach → worded pick saved; second read makes no call; failure → template reasons + note; Not today promotes an alternate.

- [X] T006 [P] [US1] Create fixture builders in `apps/server/src/picks/testing.ts` (plan views with current week items, readiness rows, roles with rounds, facts with dimensions, a small snapshot) for the states in plan.md Testing
- [X] T007 [P] [US1] Write failing tests in `apps/server/src/picks/candidates.test.ts`: plan source (to-do only, current week only, practicable types only (LATER_TYPES out), story/research items out, closed/archived/missing roles out, prefill from `practiceParams`); round source (active roles, not done, dated 0-14 days, covered rounds out, later-only round names out); dimension source (last 30 days, newest 5 graded, latest score per type and dimension, ≤ 2); question source (weak categories from readiness labels and weak dimensions, first never-practiced by id); no plan → none (data-model.md Candidate.key, Candidate.source, Candidate.title, Candidate.kind, Candidate.minutes, Candidate.type, Candidate.layer, Candidate.also, Candidate.round, Candidate.planItem, Candidate.practice)
- [X] T008 [P] [US1] Write failing tests in `apps/server/src/picks/score.test.ts`: every part of research R2 (day today/overdue/none/later, round urgency 0/1/14 days, readiness labels, dimension 1/2, balance below and at the floor and with nothing done, variety), order ties by source then key, merge of the same prefill keeping the higher score and up to 3 reasons, and fixture states (today's item wins, an unplanned round tomorrow beats an ordinary item, everything done → only non-plan candidates) (data-model.md Candidate.parts, Candidate.score)
- [X] T009 [P] [US1] Write failing tests in `apps/server/src/picks/reasons.test.ts`: template reasons 1-3 per candidate naming the day, the round and days away ("tomorrow", "in 3 days"), the dimension score and session date, the readiness label, the foundation floor (data-model.md Candidate.reasons)
- [X] T010 [US1] Implement `apps/server/src/picks/candidates.ts`, `score.ts`, `reasons.ts` (functions ≤ 30 lines)
- [X] T011 [P] [US2] Write failing tests in `apps/server/src/picks/file.test.ts`: render/read round trip of contracts/files.md, an invalid file reads as absent, fingerprint changes with day, plan build, a finished or graded session and the top-3 keys, and not with an active session
- [X] T012 [P] [US2] Write failing tests in `apps/server/src/picks/wording.test.ts`: the rendered request lists the numbered candidates with their facts and nothing else (no transcripts); answer check accepts a permutation, drops numbers above n, refuses duplicates, gaps and over-long reasons; reorder applies
- [X] T013 [P] [US1] Write failing tests in `apps/server/src/picks/view.test.ts`: fresh file → saved order and reasons; stale → ranking with template reasons and `pending`; set-aside keys skipped and the list filled from the ranking; no candidates; PickView facts, forRole, counts, fromPlan (data-model.md PickView, PicksView)
- [X] T014 [US2] Write failing tests in `apps/server/src/picks/service.test.ts` with the fake provider: refresh words and saves (`coach`, ai, generated_at); a second view and refresh make no AI call; a new day and a new finished session make the next refresh call again; scripted failure and an invalid answer save `template` with `failure` and no other provider is called; `force` calls again; concurrent refreshes make one call; not today records the key, needs no AI call, refuses an unknown key (404) and survives a concurrent refresh; no plan → no call; no library → 409
- [X] T015 [US2] Implement `apps/server/src/picks/file.ts`, `wording.ts`, `view.ts`, `context.ts`, `service.ts`, `index.ts`
- [X] T016 [US1] Write failing route tests in `apps/server/src/routes/picks.test.ts` (`GET /api/picks`, `POST /api/picks/refresh`, `POST /api/picks/not-today`, contracts/api.md), then implement `apps/server/src/routes/picks.ts` and wire it in `apps/server/src/app.ts`
- [X] T017 [P] [US1] Write failing tests in `apps/web/src/picks/usePicks.test.tsx` and `apps/web/src/picks/PickCard.test.tsx`: the hook loads, posts a refresh when pending and shows the result, Try again forces; the card shows tag, also counts, From your plan, facts, reasons, Start link to the prefill, Not today, the writing status, the failure note, none-left states (contracts/ui.md)
- [X] T018 [US1] Implement `apps/web/src/picks/` (`api.ts`, `format.ts`, `usePicks.ts`, `PickCard.tsx`, `PickCards.tsx`, `index.ts`)

**Checkpoint**: picks API and components work with the fake provider.

## Phase 4: User Story 3 + 4 - Today (P1)

**Goal**: the Today screen with progress, coming up, last session, inbox, nudges. **Independent test**: fixture data → each section's numbers, dates, labels and links; no plan → Get started.

- [X] T019 [P] [US3] Write failing tests in `apps/server/src/today/view.test.ts`: greeting facts (active roles, next event), TodayPlan done/planned (skipped excluded), minutes, today's items, ended plan, upcoming rounds within 14 days by date with the weakest readiness of the round's rows else the role's overall rows, last session (newest not running, signal, graded), inbox new count, unconfirmed active roles (suggested or no level), readiness rows (data-model.md TodayView, TodayPlan, TodayItem, UpcomingRound, LastSession)
- [X] T020 [US3] Implement `apps/server/src/today/view.ts`, `service.ts`, `index.ts`; write failing route tests in `apps/server/src/routes/today.test.ts`, then implement `apps/server/src/routes/today.ts` and wire it in `app.ts`
- [X] T021 [P] [US3] Write failing tests in `apps/web/src/today/TodayScreen.test.tsx` with the fake API: greeting and date, the pick card, This week, Coming up with labels, Last session links, Inbox count, nudges (unconfirmed level, no plan → Get started and no pick card), no library (contracts/ui.md Today)
- [X] T022 [US3] Implement `apps/web/src/today/` (`TodayScreen.tsx`, sections, `api.ts`, `format.ts`, `index.ts`), export `ReadinessRows` from `apps/web/src/plan/index.ts`, route `/today` in `apps/web/src/App.tsx`, set Today built in `apps/web/src/shell/destinations.ts` (update its tests)

## Phase 5: User Story 5 - Practice's Coach's pick tab (P2)

- [X] T023 [P] [US5] Update `apps/web/src/practice/PracticeScreen.test.tsx`: with a plan the pick tab is selected and shows the cards; See all options selects All options prefilled from the top pick; no plan → All options with the Get started note on the pick tab; a prefill or `tab=all` in the address → All options
- [X] T024 [US5] Implement the tab in `apps/web/src/practice/PracticeScreen.tsx` with `PickCards` from `apps/web/src/picks/index.ts` (research R7)

## Phase 6: User Story 6 - Readiness on the Roles board (P2)

- [X] T025 [P] [US6] Write failing tests in `apps/web/src/roles/RolesScreen.test.tsx`: a role in the plan shows the weakest label of its rows with that number on hover; a role not in the plan shows none; the foundation line shows when a plan exists
- [X] T026 [US6] Implement in `apps/web/src/roles/api.ts`, `RolesScreen.tsx`, `RoleCard.tsx`

## Phase 7: E2E, screenshots, polish

- [X] T027 Add `coach/picks-system` answers to `e2e/fixtures/ai-script.yaml` (a case for the fixture plan's Kestrel item for the screenshots, a general case)
- [X] T028 Update `e2e/plan.spec.ts` (serial): a first test with no plan (Today shows "No plan yet" and Get started, Practice opens on All options, axe clean); the journey's role round dated two days ahead; after building, Today shows "Heron incident mock" with coach reasons and "0 of 2 done", Start opens Practice prefilled, the session finishes, Today shows "1 of 2 done" and another pick; Today and Practice at 360 px (research R8)
- [X] T029 [P] Update `e2e/navigation.spec.ts` / `e2e/a11y.spec.ts` if they expect the Today placeholder; add the Practice Coach's pick capture to `e2e/screenshots/capture.screenshot.ts` (Today is a nav screen)
- [X] T030 Update `docs/architecture.md` (picks and today modules) and log implementation decisions in `docs/decisions.md`; run `npm run test:all`

## Dependencies

Phase 2 blocks all. Phase 3 (picks) blocks Phase 4's pick card and Phase 5. Phase 6 needs only
Phase 2. Phase 7 last.

## Parallel examples

- T002, T003 together; T006-T009 together; T011-T013 together; T019 with T017; T025 any time
  after Phase 2.

## Implementation strategy

MVP: Phases 1-4 (Today with the pick). Then Practice's tab, the Roles labels, E2E and
screenshots.

## Phase 8: Convergence

- [X] T031 Show "choose a library folder" with a Settings link on Practice's Coach's pick tab when there is no library (test first in `apps/web/src/practice/PracticeScreen.test.tsx`, then `apps/web/src/picks/PickCards.tsx`) per FR-026 (partial)
