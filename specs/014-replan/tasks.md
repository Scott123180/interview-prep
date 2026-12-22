---
description: "Task list for feature 014-replan"
---

# Tasks: Re-plan when behind schedule

**Input**: Design documents from `specs/014-replan/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: TDD is mandatory (constitution II): in every phase the test tasks come first and must
fail before the implementation tasks that follow. E2E is headless Playwright, added to the
existing serial plan journey (research R9).

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Add the prompt `prompts/planner/replan.md` (job `planner`, variables of contracts/files.md Prompts); its rendering is tested in T029

## Phase 2: Foundational (schemas and 012 seams)

- [X] T002 [P] Write failing tests in `packages/shared/src/plan.test.ts` for the file additions: week `extra_minutes` 0-1,200 (data-model.md File additions `plan.yaml week.extra_minutes`), item `rolled: true` (`plan.yaml item.rolled`), change line `details` ≤ 60 and source `re-plan` (`changes.jsonl change line.details`, `.source`), `ProposalFileSchema` (data-model.md Proposal file option, basis 16 hex, made, ai, plan, notes, warnings) and `weekCapacity`
- [X] T003 [P] Write failing tests in `packages/shared/src/replan.test.ts` that `ScheduleViewSchema`, `ReplanInputSchema` (extraHours 0.5-20 step 0.5, weeks ≥ 1, role, week), `ReplanPreviewSchema`, `CatchUpViewSchema` parse full examples and reject bad inputs with field paths (data-model.md API objects ScheduleView, WatchedRound, ReplanInput, DiffEntry, DiffWeek, DiffTarget, ReplanPreview, OptionView, CatchUpView; Constants REPLAN_LIMITS, SCHEDULE_STATES, REPLAN_OPTIONS)
- [X] T004 Implement `packages/shared/src/plan.ts` additions, new `packages/shared/src/replan.ts`, `PlanBody.schedule` in `planApi.ts`, `TodayPlan.schedule` in `picks.ts`; re-export from `packages/shared/src/index.ts`
- [X] T005 Write failing tests in `apps/server/src/plan/enforce.test.ts` (per-week capacities in `enforcePlan`; `weekFlags` against a week's capacity) and `apps/server/src/plan/view.test.ts` (availableMinutes includes `extra_minutes`; change details listed; source `re-plan`), then implement in `enforce.ts` and `view.ts`
- [X] T006 Extend `apps/server/src/plan/testing.ts` with builders for behind plans (fixed today, item factory with due days, anchors) used by every later test

**Checkpoint**: schemas and seams in place; existing 012/013 tests green.

## Phase 3: User Story 1 - Schedule state and the banner (P1)

**Goal**: state and reasons on every read; banner on Today; Schedule card on the plan. **Independent test**: fixture plans for each threshold give the documented state and reasons; Today shows the banner only when behind or at risk.

- [X] T007 [P] [US1] Write failing tests in `apps/server/src/plan/schedule.test.ts`: due day with and without a day; conditional and research-later items never missed; done (hand or session) and skipped not missed; on track; slightly behind at exactly 25%; behind above 25%; at risk by a missed open item and by open minutes over the time left; rounds beyond 14 days not watched; reasons wording ("over 2 weeks", "this week", "is tomorrow", "in 9 days"); headline; no current week → on track (research R1, R2; data-model.md ScheduleView, WatchedRound)
- [X] T008 [US1] Implement `apps/server/src/plan/schedule.ts` and add `schedule` to `buildPlanBody` in `apps/server/src/plan/view.ts`
- [X] T009 [P] [US1] Write a failing test in `apps/server/src/today/view.test.ts` that `TodayPlan.schedule` is the plan's schedule, then implement it in `apps/server/src/today/view.ts`
- [X] T010 [P] [US1] Write failing tests in `apps/web/src/plan/ScheduleCard.test.tsx` (card: label, reasons, "Re-plan" link when behind or at risk, "Re-plan options" otherwise, hidden without a current week; banner: headline, calm line, "Re-plan" link, nothing when on track or slightly behind) and in `apps/web/src/today/TodayScreen.test.tsx` (banner in the slot) (contracts/ui.md Today, Prep plan)
- [X] T011 [US1] Implement `apps/web/src/plan/ScheduleCard.tsx` (`ScheduleCard`, `ScheduleBanner`), export the banner from `apps/web/src/plan/index.ts`, render it in `apps/web/src/today/TodayScreen.tsx` and the card in `apps/web/src/plan/PlanScreen.tsx`; styles in `apps/web/src/styles/base.css`

## Phase 4: User Story 2 - Roll forward (P1)

**Goal**: small slips move forward on read, logged, undoable, once. **Independent test**: one missed drill moves to this week's next practice day; Undo puts it back and it stays.

- [X] T012 [P] [US2] Write failing tests in `apps/server/src/plan/roll.test.ts`: moves to the first practice day from today; to a later week when this week has no room or no practice day left; never on or after the item's round; respects the mock limit; already-rolled items stay; nothing when behind (> 25%) or on track; positions before/after and summary text (research R3)
- [X] T013 [P] [US2] Write failing tests in `apps/server/src/plan/value.test.ts` and `apps/server/src/plan/place.test.ts` for deadlines, value parts and must-do (research R4) and room (current week capped by practice days left), slots and `place` in drop and keep modes with the floor step (research R5)
- [X] T014 [US2] Implement `apps/server/src/plan/value.ts`, `place.ts`, `roll.ts`
- [X] T015 [US2] Write failing tests in `apps/server/src/plan/service.test.ts` (read rolls and logs one auto-adjust line with `rolled: true`; Undo restores and the next read does not roll again; behind plan does not roll), then run the roll in `current()` of `apps/server/src/plan/service.ts`

## Phase 5: User Story 3 - Options, preview and apply (P1)

**Goal**: the four options previewed, applied as one entry, undone in one press. **Independent test**: each option's proposal for a fixture plan; apply + undo; stale refused; E2E journey.

- [X] T016 [P] [US3] Write failing tests in `apps/server/src/plan/options.test.ts`: trim (must-do kept, lowest value dropped, missed into this week, spill to a later week before the round, floor drops, past drops become skipped, future drops removed, summary); add-time (smallest 30-min step, the max when it cannot fit, leftovers listed, `extra_minutes` on the weeks); narrow (default role furthest/undated, kept items before a round within 14 days, unavailable without overlays); pause (soft items +1 week, tied stay, missed tied to this week, a week added, 12-week cap) (research R6)
- [X] T017 [P] [US3] Write failing tests in `apps/server/src/plan/diff.test.ts`: drop/keep/move/add entries with reasons and layer names, day-only change not listed, weeks before/after with capacity, readiness minutes before/after and "no practice left" warning (research R8; data-model.md DiffEntry, DiffWeek, DiffTarget)
- [X] T018 [US3] Implement `apps/server/src/plan/options.ts` and `apps/server/src/plan/diff.ts`
- [X] T019 [US3] Write failing tests in `apps/server/src/plan/replan.test.ts` (service with temp library and fixed clock): catchUp lists four options with previews and Trim recommended; preview writes nothing (plan file bytes equal); apply writes the plan with a new stamp and one `re-plan` line with details; undo restores and keeps hand done marks; stale basis → 409; invalid inputs → 422; no plan → 404; two re-plans in a row: undoing the older one → 409 `overtaken` (research R8)
- [X] T020 [US3] Implement `apps/server/src/plan/replan.ts` (basis, catchUp, preview, apply), undo's done-mark carry in `apps/server/src/plan/patches.ts`, compose into `apps/server/src/plan/service.ts`, export `diffOf` and `Proposal` from `apps/server/src/plan/index.ts`
- [X] T021 [US3] Write failing route tests in `apps/server/src/routes/plan.test.ts` for GET `/api/plan/catch-up`, POST `/catch-up/preview`, POST `/catch-up/apply` (contracts/api.md), then implement in `apps/server/src/routes/plan.ts`
- [X] T022 [P] [US3] Write failing tests in `apps/web/src/plan/PlanDiff.test.tsx` (rows per kind, hours table, readiness list, warnings, empty text) and `apps/web/src/plan/CatchUpScreen.test.tsx` (title by state, Trim selected and recommended, switching options shows their previews, Add time inputs + Update preview, Narrow role select, Apply navigates to the plan, stale shows the message and the new preview, no plan) with a fake API (contracts/ui.md Re-plan)
- [X] T023 [US3] Implement `apps/web/src/plan/PlanDiff.tsx`, `OptionCards.tsx`, `CatchUpScreen.tsx`, client calls in `apps/web/src/plan/api.ts`, wording in `apps/web/src/plan/format.ts` (source label "Re-plan"), route `/plan/catch-up` in `apps/web/src/App.tsx`, exports in `apps/web/src/plan/index.ts`, styles in `apps/web/src/styles/base.css`
- [X] T024 [US3] Add the E2E journey to `e2e/plan.spec.ts` (serial, after the build journey): write a behind plan relative to today → Today banner → Re-plan → Trim preview lists the dropped item → Apply → the plan no longer has it and What changed has the Re-plan entry → Undo → the item is back; a11y check on the re-plan screen; 360 px check

## Phase 6: User Story 4 - Rebuild through the planner (P2)

**Goal**: one planner call for the remaining weeks, checked and enforced, previewed and applied. **Independent test**: fake provider answers valid, rule-breaking and refused drafts.

- [X] T025 [P] [US4] Write failing tests in `apps/server/src/plan/rebuild.test.ts`: the rendered request has the remaining weeks renumbered, the time left this week, done and missed items and no transcripts; a valid answer merges (past missed → skipped, done kept, new ids after the highest, current-week days before today moved); a rule-breaking answer is repaired (non-practice day moved, over-capacity trimmed, listed as warnings); a week without foundation → refused; AI failure → typed error (research R7)
- [X] T026 [US4] Implement `apps/server/src/plan/rebuild.ts` and the rebuild path of `replan.ts` (proposal file read/write, apply from the proposal, 404 without one)
- [X] T027 [US4] Write failing service tests in `apps/server/src/plan/replan.test.ts` for rebuild (preview saves `proposal.yaml` and changes no plan; apply from it; stale; refused → 502 `plan_rejected`; failure → 502 `ai_failed`), then make them pass
- [X] T028 [US4] Add the rebuild panel to `apps/web/src/plan/OptionCards.tsx` (planner named, what is sent, Ask the planner, busy, failure with Try again, its preview selectable) with tests in `apps/web/src/plan/CatchUpScreen.test.tsx`

## Phase 7: User Story 5 - Fit a week (P2)

**Goal**: "Fit to N h" on over-capacity weeks; week-trim and week-move. **Independent test**: a week 1 h over: trim drops lowest value; move places in later weeks.

- [X] T029 [P] [US5] Write failing tests in `apps/server/src/plan/options.test.ts` for week-trim (no spill, must-do kept, floor) and week-move (lowest value leaves first, before the round, leftovers stay) and in `apps/server/src/plan/replan.test.ts` for `catchUp(week)` (only week options; a past week → 422)
- [X] T030 [US5] Implement week options in `apps/server/src/plan/options.ts` and the week scope in `replan.ts`
- [X] T031 [US5] Write failing tests in `apps/web/src/plan/PlanScreen.test.tsx` (over-capacity flag of a current or later week links "Fit to 5 h" to `/plan/catch-up?week=n`; the 012 placeholder is gone; past weeks have no link) and in `CatchUpScreen.test.tsx` (week title "Fit week 3 to 5 h", two options), then implement in `apps/web/src/plan/WeekCard.tsx` and `CatchUpScreen.tsx`

## Phase 8: Polish & cross-cutting

- [X] T032 Add `e2e/screenshots/behind.screenshot.ts` (shift the fixture plan's start a week earlier in the screenshot library, capture Today with the banner and `/plan/catch-up`) and a `behind` project after the main one in `playwright.screenshots.config.ts`
- [X] T033 [P] Update `docs/architecture.md` (re-plan paragraph) and `specs/012-prep-plan/contracts/files.md` cross-reference to 014's additions
- [X] T034 Run `npm run test:all`; fix lint, types and timing (< 300 s, zero skipped)

## Dependencies

- Phase 2 blocks all stories. US1 (schedule) blocks US2 (roll uses missed items) and US3
  (options use the schedule); US2's `value.ts`/`place.ts` block US3 and US5. US4 needs US3's
  service part. US5 needs US3's screen.

## Parallel examples

- Phase 2: T002 and T003 together. US1: T007, T009, T010 together. US3: T016, T017 and T022
  together. US4: T025 alongside T022/T023.

## Phase 9: Convergence

- [X] T035 Keep must-do items in the week options (placed in keep mode, never dropped) in `apps/server/src/plan/options.ts` with a test in `options.test.ts` per FR-023 (partial)
- [X] T036 List every readiness target before and after in `apps/web/src/plan/PlanDiff.tsx` (the empty text only without targets) with tests per FR-017 (partial)
- [X] T037 Align FR-010's round part (the item's deadline within 14/28 days) in `research.md` and log the decision in `docs/decisions.md` per FR-010 (contradicts)
- [X] T038 Add the `createReplan` and `createRebuild` factory closures to Complexity Tracking in `plan.md` per Constitution (functions ≤ 30 lines) (partial)

## Implementation strategy

MVP = Phases 1-5 (detection, roll, the four options with preview and apply, E2E). Then rebuild
(US4), fit a week (US5) and polish.
