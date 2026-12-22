---
description: "Task list for feature 012-prep-plan"
---

# Tasks: Prep plan

**Input**: Design documents from `specs/012-prep-plan/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: TDD is mandatory (constitution II): in every phase the test tasks come first and must
fail before the implementation tasks that follow. E2E is one headless Playwright journey.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Add the prompt files `prompts/planner/system.md` and `prompts/planner/plan.md` (job `planner`, variables per contracts/files.md); their rendering is tested in T009

## Phase 2: Foundational (shared schemas, pure helpers, module seams)

- [X] T002 [P] Write failing tests in `packages/shared/src/plan.test.ts` for the week helpers (`mondayOf`, `addDays`, `weekOf`, `weekRange`, `weeksForHorizon`), `IntakeFileSchema` (data-model.md Intake: tracks, target_levels, weeks/until exactly one, weekly_hours steps, days, roles, self_ratings, notes) and `PlanFileSchema` (data-model.md Plan, Layer, Week, Item, Target; load checks: Monday start, item layers, unique ids) with field paths, and `ChangeLineSchema`/`UndoLineSchema`/`PatchSchema`
- [X] T003 [P] Write failing tests in `packages/shared/src/planApi.test.ts` for `IntakeInputSchema` (camelCase, blank strings absent), `RulesInputSchema` (floor 25-75 message "Keep the foundation at 25% or more.", mocks 1-7, ≥ 1 day), `ItemStatusInputSchema`, and that `PlanViewSchema` parses a full example (data-model.md API objects)
- [X] T004 Implement `packages/shared/src/plan.ts` (data-model.md Intake.tracks, Intake.target_levels, Intake.weeks, Intake.until, Intake.weekly_hours, Intake.days, Intake.level_today, Intake.current_role, Intake.roles, Intake.self_ratings, Intake.notes, Intake.saved; Plan.start, Plan.weekly_minutes, Plan.rules, Plan.generated, Plan.generated_with, Plan.note, Plan.layers, Plan.weeks, Plan.readiness; Layer.id, Layer.summary, Layer.rounds; Week.theme, Week.items; Item.id, Item.title, Item.layer, Item.also, Item.kind, Item.minutes, Item.day, Item.category, Item.question, Item.collection, Item.round, Item.condition, Item.reason, Item.status; Target.layer, Target.round, Target.category, Target.target; ChangeLine, UndoLine, Patch) and `planApi.ts` (data-model.md API objects IntakeView, PlanView, PlanBody, Rules, LayerView, WeekView, ItemView, ReadinessView, ChangeEntry, ItemStatusInput); re-export from `index.ts`
- [X] T005 [P] Write failing tests in `apps/server/src/history/facts.test.ts` for `factsOf` (day, `answered` from transcript entries, `score` = mean of report dimension scores, null without a ready report, active → interrupted when not running) and in `apps/server/src/inbox/service.test.ts` for `changes()` (applied changes newest first with `undoneAt`)
- [X] T006 Implement `history/facts.ts` + `facts()` on the history service and `changes()` on the inbox service (exported types through each `index.ts`); hoist history and inbox creation in `apps/server/src/app.ts`

**Checkpoint**: shared contracts in place; `npm run test:changed` green.

## Phase 3: User Story 1 + 2 - Build a plan that fits (P1)

**Goal**: intake saved, one planner call, checked and enforced plan saved and logged. **Independent test**: fake planner → `intake.yaml`, `plan.yaml`, one `generation` line; scripted over-capacity and under-floor answers are trimmed; no-foundation is refused.

- [X] T007 [P] [US2] Write failing tests in `apps/server/src/plan/enforce.test.ts`: days move to the nearest practice day; extra mocks dropped from the end; floor trimming (10% foundation → ≥ 25%); capacity trimming skips foundation items that would break the floor; shared items count toward the foundation; refusal when a week has overlay time and no foundation; refusal when nothing is left; every drop listed with its week and reason (D-177)
- [X] T008 [P] [US2] Write failing tests in `apps/server/src/plan/answer.test.ts`: `checkAnswer` drops items of unknown layers and out-of-range weeks, clears unknown question/category/collection/round, question sets category, filters `also`, numbers ids, checks readiness targets (research R3)
- [X] T009 [P] [US1] Write failing tests in `apps/server/src/plan/request.test.ts`: the rendered prompt holds the weeks with dates, weekly minutes, rules, the included roles' rounds with plan weeks and confirmed themes only, scores per category, at most 150 questions; nothing from roles not included
- [X] T010 [P] [US1] Write failing tests in `apps/server/src/plan/files.test.ts`: intake and plan render/read round trips of contracts/files.md, errors naming file and field, change log read (bad lines reported as `line <n>`, next id) and append (newline repair)
- [X] T011 [US1] Write failing tests in `apps/server/src/plan/service.test.ts` for `build` with the fake provider: first build writes intake, plan and a `generation` line; scripted over-capacity and under-floor answers are saved trimmed with `trimmed` in the line; no-foundation answer → 502 `plan_rejected`, intake saved, plan unchanged; AI failure → 502 `ai_failed`; second build → `revision` with the previous plan in `before`; invalid input (unknown level, inactive role, horizon) → 422 with the field; no library → 409; `intake()` view
- [X] T012 [US1] Implement `apps/server/src/plan/enforce.ts`, `answer.ts`, `request.ts`, `files.ts`, the `build`/`intake` parts of `service.ts` and `index.ts`
- [X] T013 [US1] Write failing route tests in `apps/server/src/routes/plan.test.ts` for `GET /api/plan/intake`, `POST /api/plan` and `GET /api/plan` (contracts/api.md), then implement `apps/server/src/routes/plan.ts` and wire it in `app.ts`
- [X] T014 [P] [US1] Write failing tests in `apps/web/src/plan/intakeForm.test.ts` (form ↔ IntakeInput, prefill from a saved intake dropping inactive roles, `stepErrors` per step) and `apps/web/src/plan/IntakeScreen.test.tsx` (steps, Next blocked with named errors, Back keeps values, privacy line names the planner, build busy state, draft summary with "Open my plan", failure with Try again, no library, existing plan → "Rebuild my plan")
- [X] T015 [US1] Implement `apps/web/src/plan/intakeForm.ts`, `IntakeScreen.tsx`, `api.ts`, `index.ts`, route `/plan/start` in `apps/web/src/App.tsx`

## Phase 4: User Story 3 + 4 - Follow the plan, filter by layer (P1/P2)

**Goal**: plan screen with layers, weeks, capacity, items, states, Practice links, Show filter. **Independent test**: a session for the item's role and question in week 1 marks it done.

- [X] T016 [P] [US3] Write failing tests in `apps/server/src/plan/progress.test.ts` (D-180: kinds, week window, question vs category, role for overlays, answered and not running, one session one item, hand state wins)
- [X] T017 [P] [US3] Write failing tests in `apps/server/src/plan/view.test.ts`: layer names (company, company · title on clash), role state, next dated round, shares rounded to 5, week planned/available/foundation minutes, flags (over capacity, mocks, floor), current week and ended, coach note from the newest not-undone change, `notInPlan`, item category and question titles
- [X] T018 [US3] Write failing tests in `apps/server/src/plan/service.test.ts` for `view` (no library, no plan, invalid plan file issue) and `setStatus` (done/skipped/todo saved; 409 `done_by_session`; 404 unknown item), and route tests for `PUT /api/plan/items/:id`
- [X] T019 [US3] Implement `apps/server/src/plan/progress.ts`, `view.ts`, `view`/`setStatus` in `service.ts`, the route
- [X] T020 [P] [US3] Write failing tests in `apps/web/src/plan/links.test.ts` and `format.test.ts` (practice link with question or type plus role and round; hours/minutes; week range "Dec 21–27"), and in `apps/web/src/practice/PracticeScreen.test.tsx` for `?type=` and an address question or type winning over the round hint (D-183)
- [X] T021 [P] [US3] Write failing tests in `apps/web/src/plan/PlanScreen.test.tsx`: no library → Settings link (FR-033); no plan → Get started; invalid file notice; header subtitle and Start link; layer cards and shares; week capacity line and flags; item facts, reason, condition, Practice link, Done/Skip/Not done/Restore calls; done by session shows the session link and no Not done; Show filter keeps `?layer=` and lists only that layer's items (US4); empty week text
- [X] T022 [US3] Implement `apps/web/src/plan/links.ts`, `format.ts`, `PlanScreen.tsx`, `WeekCard.tsx`, `PlanItemRow.tsx`, the `?type=` prefill in `apps/web/src/practice/` (`PracticeScreen.tsx`, `setupForm.ts`, `SetupForm.tsx`), route `/plan`, destination `plan` built (`apps/web/src/shell/destinations.ts` and its tests), styles in `apps/web/src/styles/base.css`

## Phase 5: User Story 5 + 7 - What changed, undo, rules (P1/P2)

**Goal**: merged change list with Undo; editable rules. **Independent test**: remove Saturday → items move and a `rules` line is logged → Undo restores both.

- [X] T023 [P] [US5] Write failing tests in `apps/server/src/plan/patches.test.ts`: positions of items, `matches(plan, after)`, `applyPatch(plan, before)` for plan/rules/items, generation undo → no plan (D-178)
- [X] T024 [US5] Write failing tests in `apps/server/src/plan/service.test.ts` for `undo` (revision restores the previous plan; generation removes the plan; rules restores rules and items; already undone 409; overtaken 409; unknown 404) and `saveRules` (validation, day moves applied, mocks and floor flagged not fixed, one `rules` line, nothing logged when unchanged), and the merged `changes` in the view (plan + inbox, newest first, sources, undone dates, details from `trimmed`); route tests for `PUT /api/plan/rules` and `POST /api/plan/changes/:id/undo`
- [X] T025 [US5] Implement `apps/server/src/plan/patches.ts`, `undo`/`saveRules` in `service.ts`, the merged changes in `view.ts`, the routes
- [X] T026 [P] [US5] Write failing tests in `apps/web/src/plan/ChangesCard.test.tsx` (entries, source tags, Undo calls the plan or inbox endpoint, Undone date, refusal message) and `RulesCard.test.tsx` (rules list, edit form, Save, validation message)
- [X] T027 [US5] Implement `apps/web/src/plan/ChangesCard.tsx`, `RulesCard.tsx`, the coach note in `PlanScreen.tsx`

## Phase 6: User Story 6 - Readiness (P2)

**Goal**: readiness labels on the plan and the role Prep tab. **Independent test**: target 3.5, one graded role session at 3.7 → "On track", number on hover.

- [X] T028 [P] [US6] Write failing tests in `apps/server/src/plan/readiness.test.ts` (D-181: role filter for overlays, round preference, latest three, labels at the thresholds, not measured)
- [X] T029 [US6] Implement `apps/server/src/plan/readiness.ts` and readiness in `view.ts`
- [X] T030 [P] [US6] Write failing tests in `apps/web/src/ui/ReadinessLabel.test.tsx` (label text, title, press shows and hides the number) and `apps/web/src/roles/PrepPanel.test.tsx` for the "Readiness and plan" card (no plan, role not in plan, readiness rows, this week and next items, link to `/plan?layer=`)
- [X] T031 [US6] Implement `apps/web/src/ui/ReadinessLabel.tsx`, `apps/web/src/plan/ReadinessCard.tsx`, `apps/web/src/roles/PlanForRole.tsx`, `getPlan` in `apps/web/src/roles/api.ts`, and replace the placeholder in `PrepPanel.tsx`

## Phase 7: User Story 8 - Auto-adjust (P2)

**Goal**: moved round dates shift keyed items, logged and undoable. **Independent test**: move a round one week → items move one week, one `auto-adjust` line → Undo restores them and they stay.

- [X] T032 [P] [US8] Write failing tests in `apps/server/src/plan/adjust.test.ts` (D-179: shift by plan weeks, clamped, same-week moves nothing, anchors updated, removed or undated rounds ignored, one move per round)
- [X] T033 [US8] Write failing tests in `apps/server/src/plan/service.test.ts`: a role edit that moves a round shifts items on the next `view` and logs one `auto-adjust` line; undo restores and the items do not move again
- [X] T034 [US8] Implement `apps/server/src/plan/adjust.ts` and the reconcile step in `service.ts`

## Phase 8: Polish and cross-cutting

- [X] T035 Add the fake `planner/system` answer to `e2e/fixtures/ai-script.yaml` and the screenshot fixture `e2e/fixtures/plan-library/plans/main/` (intake, plan, changes); seed it in `playwright.screenshots.config.ts` (`e2e/support/servers.ts` accepts several seeds); add a test in `apps/server/src/plan/fixtures.test.ts` that the fixture files load without issues
- [X] T036 Write `e2e/plan.spec.ts` (headless): add a role via the API → Getting started → build → plan shows weeks → Show the role → follow the item's Practice link and finish a one-question session → the item shows done with a session link → edit rules (remove a day) → What changed lists it → Undo → rules back; axe check on the intake and plan
- [X] T037 Extend `e2e/screenshots/capture.screenshot.ts` with `plan-intake` (step 1), and the role Prep tab readiness; the plan itself is captured with the nav screens
- [X] T038 Update `docs/architecture.md` (plan paragraph) and confirm `npm run test:all` is green and under 300 s

## Phase 9: Convergence

- [X] T039 Check at 360 px that Getting started and the Prep plan (with a plan) do not scroll sideways, in `e2e/plan.spec.ts`, per FR-032 (partial)
