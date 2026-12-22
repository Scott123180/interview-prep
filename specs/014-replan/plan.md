# Implementation Plan: Re-plan when behind schedule

**Branch**: `014-replan` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

The plan module (012, `apps/server/src/plan/`) gains pure functions for the schedule state
(`schedule.ts`: missed items, watched rounds, thresholds, reasons), the roll forward (`roll.ts`),
item value and must-do (`value.ts`), a placement engine (`place.ts`), the re-plan options
(`options.ts`: trim, add time, narrow, pause, and the two week options), the preview diff
(`diff.ts`) and the planner rebuild (`rebuild.ts`, prompt `prompts/planner/replan.md`). The service
runs the roll forward after 012's round reconcile inside `current()`, adds `schedule` to the plan
view, and gets `catchUp`, `preview` and `apply` (`replan.ts`, composed into the service).
Apply writes the proposed plan with a new stamp and one `re-plan` change line holding the whole
previous plan, so 012's Undo restores it. Today shows the banner from `plan.schedule`; the plan
screen gets a Schedule card and "Fit to N h" links; a new screen `/plan/catch-up` shows the
options, inputs, the rebuild panel and a reusable `PlanDiff` preview with Apply.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM

**Primary Dependencies**: existing only (Hono, zod 4, yaml 2, React 19, react-router)

**Storage**: `plans/main/plan.yaml` (two optional fields), `changes.jsonl` (source `re-plan`,
optional `details`), new `plans/main/proposal.yaml` (rebuild proposal), all through 012's atomic
writer and queue.

**Testing**: Vitest. Shared: new schemas and file additions. Server (pure, fixed clock): due days
and missed items, every threshold and reason, watched rounds, roll forward (fits, no room, deadline,
rolled once), value and must-do, room and slots, each option (trim drop + floor, add-time step and
max, narrow default role and kept items, pause shift + tied + 12 weeks, week-trim, week-move), diff
(drop, keep, move, add, weeks, readiness), basis; rebuild with the fake provider (valid, rule
breaking repaired, refused, failure, current-week days); service (roll logged and undone, no write
on preview, apply + undo, stale, rebuild proposal apply); routes in-process. Web: CatchUpScreen
(options, inputs, apply, stale), PlanDiff, Schedule card and Fit link, Today banner. E2E: one
serial journey in `e2e/plan.spec.ts`. Screenshots: catch-up and Today with banner.

**Target Platform**: local web app, server on 127.0.0.1

**Project Type**: web application (npm workspaces)

**Performance Goals**: all deterministic options for a 12-week plan of up to 240 items computed
per read in well under 50 ms; the planner call only on press.

**Constraints**: no AI outside Rebuild; nothing changes before Apply except the logged roll;
functions ≤ 30 lines except Complexity Tracking; 360 px.

**Scale/Scope**: 3 routes, 1 new screen, 3 changed screens, 1 prompt, ~9 new server files.

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-207–D-211), plan decisions (D-212–D-218) logged | Pass |
| II. TDD, fast | pure rules tested with fixtures and a fixed clock; fake provider; one E2E journey added to an existing serial file | Pass |
| III. Headless E2E | existing headless configs; screenshot project stays headless | Pass |
| IV. Files are truth | additions are optional fields of 012's files; the proposal is a YAML file with a schema; state is derived on read | Pass |
| V. AI behind interfaces | Rebuild uses `forJob('planner')` with 012's answer schema; failures typed; the panel names the planner and what is sent | Pass |
| VI. Suggestions | every option is a preview until Apply; Apply and the roll forward are logged with Undo | Pass |
| VII. Simple UI | Apply is the one primary action; radio cards; 360 px | Pass |
| VIII. Small, modular | all in the plan module's own files; Today reads the plan view only; web Today imports `ScheduleBanner` from `plan/index.ts` | Pass |
| IX. Review | analyze, code-review, converge | Pass |

Post-design re-check: Pass.

## Project Structure

### Documentation (this feature)

```text
specs/014-replan/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md  contracts/files.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── plan.ts            extra_minutes, rolled, source re-plan, change details, ProposalFileSchema, weekCapacity
├── planApi.ts         PlanBody.schedule
├── picks.ts           TodayPlan.schedule
├── replan.ts          new: REPLAN_LIMITS, states, options, ScheduleView, ReplanInput, ReplanPreview, CatchUpView
└── index.ts           re-export
prompts/planner/replan.md   new
apps/server/src/plan/
├── schedule.ts        dueDay, missedItems, watchedRounds, scheduleOf (pure)
├── roll.ts            rollForward (pure)
├── value.ts           deadlines, valueOf, mustDo (pure)
├── place.ts           room, slot, place, keepFloor (pure)
├── options.ts         trim, addTime, narrow, pause, weekTrim, weekMove → Proposal (pure)
├── diff.ts            diffOf → ReplanPreview (pure)
├── rebuild.ts         replan request + planner call + merge
├── replan.ts          catchUp, preview, apply (service part; basis, proposal file)
├── enforce.ts         enforcePlan per-week capacities; weekFlags with capacity
├── view.ts            availableMinutes = capacity; schedule; change details
├── patches.ts         undo keeps hand done marks for re-plan lines
├── service.ts         roll in current(); exposes catchUp/preview/apply
└── index.ts           + diffOf, Proposal
apps/server/src/today/view.ts   TodayPlan.schedule
apps/server/src/routes/plan.ts  3 routes
apps/web/src/plan/
├── CatchUpScreen.tsx  new screen
├── OptionCards.tsx    radio cards + inputs + rebuild panel
├── PlanDiff.tsx       reusable preview (exported for 015)
├── ScheduleCard.tsx   plan screen card + ScheduleBanner (Today)
├── WeekCard.tsx       Fit link
├── api.ts, format.ts, index.ts
apps/web/src/today/TodayScreen.tsx   banner
apps/web/src/App.tsx                 /plan/catch-up
e2e/plan.spec.ts                     + behind journey
e2e/screenshots/behind.screenshot.ts new; playwright.screenshots.config.ts projects
docs/architecture.md                 re-plan paragraph
```

**Structure Decision**: re-planning edits the plan's own files with the plan's own rules, so it
lives in the plan module as separate pure files; the service file only sequences. Nothing outside
the plan module needs its internals: Today reads `PlanView`, and 015 will use the exported
`diffOf` and `apply`.

## Plan decisions (logged in docs/decisions.md)

- D-212: schedule thresholds and missed-item rule (research R1, R2).
- D-213: roll forward on read with `rolled: true` so an item rolls at most once (R3).
- D-214: value score, deadlines and must-do (R4).
- D-215: placement, current-week room by practice days left, dropping = skip past / remove
  future (R5).
- D-216: the option algorithms and defaults (R6), including Narrow's default role and Pause adding
  a week.
- D-217: rebuild: remaining weeks renumbered, per-week capacities, proposal file (R7).
- D-218: apply with basis check, new `generated` stamp, one `re-plan` line with the whole previous
  plan; undo keeps hand done marks (R8).

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| `createPlanService` closure grows (already noted in 012) | the re-plan part needs the same queue, current() and append | a second service would duplicate the queue and race on plan.yaml |
| `createReplan` and `createRebuild` factory closures exceed 30 lines | each holds small functions (≤ 30 lines) that share one core: queue, writers, the planner job | module-level functions would need the core threaded through every call |
| `place()` may exceed 30 lines | one loop with slot, room, deadline and mock checks reads best together | splitting hides the order of the checks the research documents |
