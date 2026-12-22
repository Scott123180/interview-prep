# Implementation Plan: Prep plan

**Branch**: `012-prep-plan` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

A new server module `apps/server/src/plan/` owns the library folder `plans/main/`: `intake.yaml`
(what the person told the coach), `plan.yaml` (the layered plan: start Monday, weekly capacity,
rules, layers with the round dates they are keyed to, weeks with items, readiness targets, coach
note) and `changes.jsonl` (append-only change log with before/after patches and undo lines).
Building a plan saves the intake, makes one `forJob('planner').complete` call (prompts
`planner/system` and `planner/plan`, answer checked with zod), checks references against the
content and the included roles, then enforces practice days, mocks per week, the foundation floor
and capacity with pure functions that trim from the end of each week (or refuse the draft when a
week has overlay time and no foundation time), writes `plan.yaml` atomically and logs a
`generation` or `revision` line. Reads run one deterministic reconcile first: round dates the plan
remembers are compared with the role files and keyed items are shifted (`auto-adjust`, logged).
The view derives everything else on read: item states from session facts (a new public
`facts()` on the history module), readiness from graded scores against the targets, week
capacity and flags, layer shares, and What changed merged from the plan log and the inbox log (a
new public `changes()` on the inbox module). Hand marks, rule edits and undo are the other writes,
all through one queue. The web app gets `/plan/start` (four-step intake) and `/plan` (layers,
capacity, Show filter, weeks with items, readiness, What changed with Undo, rules editor), and the
role Prep tab's readiness placeholder becomes the role's readiness and current overlay items.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM

**Primary Dependencies**: existing only (Hono, zod 4, yaml 2, React 19, react-router)

**Storage**: library `plans/main/intake.yaml`, `plans/main/plan.yaml` (rewritten atomically with
`writeFileAtomic`), `plans/main/changes.jsonl` (appended). Reads `roles/`, `sessions/`,
`inbox/changes.jsonl` through those modules' public interfaces.

**Testing**: Vitest. Shared: intake, plan and change-line schemas (field paths), date helpers.
Server (pure): weeks math, answer checking, enforcement (over capacity, under floor, no
foundation, days, mocks), progress matching, readiness formula, auto-adjust, undo patches, prompt
rendering; service with the fake provider (scripted over-capacity and under-floor answers,
failure keeps the plan, revision and undo, hand marks, rules, reconcile), file read/render, routes
in-process. Web: intake form state (pure), IntakeScreen steps, PlanScreen (filter, items, flags,
changes, rules, readiness label), Prep tab card. E2E (headless, fake provider):
`e2e/plan.spec.ts`, one journey; screenshots gain the intake, the plan and the role Prep tab.

**Target Platform**: local machine, server on 127.0.0.1

**Project Type**: web application (npm workspaces)

**Performance Goals**: a plan view reads a handful of small files plus the history index (already
stat-cached); no new hot path. The planner call itself has a 300 s limit (same as the grader).

**Constraints**: one AI call per build, never automatic; auto-adjust is deterministic and makes no
AI call; functions ≤ 30 lines except Complexity Tracking; 360 px; suite well under 300 s

**Scale/Scope**: 6 routes, 3 new file types, 2 prompt files, 2 new screens, 1 changed panel, 1
E2E journey

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-170–D-174), plan decisions (D-175–D-184) logged | Pass |
| II. TDD, targeted, fast | tests first per task; pure rules tested directly; fake provider; one E2E journey | Pass |
| III. Headless E2E | `e2e/plan.spec.ts` against the fake provider and the temp library | Pass |
| IV. Files are truth | intake, plan and change log are readable files with zod schemas and file/field errors; derived values computed on read; prompts are files | Pass |
| V. AI behind interfaces | `forJob('planner')` with a schema; typed failures → 502 `ai_failed`; the intake names the provider and model and what is sent | Pass |
| VI. Suggestions | every app-made plan change is logged with reason and before/after and can be undone; inbox changes shown in the same list | Pass |
| VII. Simple, accessible UI | one primary action per screen (Next/Build, Start next item); labelled regions; readiness number on hover and press; 360 px | Pass |
| VIII. Small, modular, typed | plan uses `RoleService.list/get`, `HistoryService.facts`, `Inbox.changes` only; web plan module does not import roles internals (roles calls the plan API itself; the readiness label lives in `ui/`) | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/012-prep-plan/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/files.md  contracts/api.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── plan.ts               new: constants, IntakeFileSchema, PlanFileSchema, change lines, week/day helpers (pure)
├── planApi.ts            new: IntakeInput, IntakeView, PlanView (+ items, weeks, layers, readiness, changes), RulesInput, ItemStatusInput
└── index.ts              re-exports
prompts/planner/          system.md, plan.md
config/ai.yaml            unchanged (planner job exists)
apps/server/src/
├── plan/
│   ├── index.ts          public: createPlanService, PlanService
│   ├── files.ts          read/render intake.yaml and plan.yaml; read/append changes.jsonl
│   ├── answer.ts         PlannerAnswerSchema, checkAnswer (references → plan weeks)
│   ├── enforce.ts        moveOffDays, capMocks, keepFloor, fitCapacity, enforcePlan (pure)
│   ├── request.ts        planner prompt variables from intake, roles, content, scores
│   ├── progress.ts       matchSessions(plan, facts) → item states (pure)
│   ├── readiness.ts      readinessOf(target, facts) (pure)
│   ├── adjust.ts         reconcileRounds(plan, roleRounds) (pure)
│   ├── patches.ts        positions, applyPatch, canUndo (pure)
│   ├── view.ts           buildPlanView (pure)
│   └── service.ts        createPlanService: view, intake, build, setStatus, saveRules, undo
├── history/              + facts(): SessionFact[] (public)
├── inbox/                + changes(): ChangeView[] (public)
├── routes/plan.ts        GET/POST /plan, GET /plan/intake, PUT /plan/items/:id, PUT /plan/rules, POST /plan/changes/:id/undo
└── app.ts                history and inbox built before the plan service
apps/web/src/
├── plan/
│   ├── index.ts          PlanScreen, IntakeScreen
│   ├── api.ts            getPlan, getIntake, buildPlan, setItemStatus, saveRules, undoPlanChange, undoInboxChange
│   ├── intakeForm.ts     form state ↔ IntakeInput, step checks (pure)
│   ├── IntakeScreen.tsx  stepper + DirectionStep, AboutStep, SelfCheckStep, PlanStep
│   ├── PlanScreen.tsx    header, coach note, LayerCards, ShowFilter, WeekList, side cards
│   ├── WeekCard.tsx  PlanItemRow.tsx  ChangesCard.tsx  RulesCard.tsx  ReadinessCard.tsx
│   ├── links.ts          practiceLink(item) (pure)
│   └── format.ts         hours, minutes, week ranges, labels (pure)
├── ui/ReadinessLabel.tsx label with number on hover and on press (shared by plan and roles)
├── roles/PlanForRole.tsx readiness + overlay items on the Prep tab (calls GET /api/plan)
├── practice/             `?type=` prefill; an explicit question or type from the address wins over round hints
├── shell/destinations.ts plan built (milestone null)
├── App.tsx               /plan, /plan/start
└── styles/base.css       week, item, capacity bar, filter, readiness styles
e2e/fixtures/ai-script.yaml        + planner/system answer
e2e/fixtures/plan-library/plans/main/   fixture intake, plan and changes for screenshots only
e2e/plan.spec.ts                   one journey
e2e/screenshots/capture.screenshot.ts  + plan-intake, plan, role-prep readiness
playwright.screenshots.config.ts   seeds the plan fixture too
docs/architecture.md               plan paragraph
```

**Structure Decision**: the plan is its own server module; everything it needs from other
modules comes through narrow `Pick<>` dependencies on their public interfaces (two new small
methods: `history.facts()` and `inbox.changes()`). All plan rules are pure functions over plain
data so they are unit-tested without files; the service only sequences reads, the AI call and
writes through one queue.

## Key design points

- **Weeks** (`shared/plan.ts`): weeks run Monday-Sunday; `start` is the Monday of the build day
  (local); `weekOf(start, day) = floor(daysBetween / 7) + 1`; horizon `weeks` (1-12) or `until`
  (a date → weeks to cover it, 1-12, refused outside).
- **Build** (`service.build`): validate input (scale, taxonomy, active roles) → write
  `intake.yaml` → load role details of included roles → one planner call outside the queue (300 s)
  → `checkAnswer` → `enforcePlan` → queue: write `plan.yaml`, append `generation` (no plan before)
  or `revision` (before = previous plan) line. Refusal: 502 `plan_rejected` with the reason; AI
  failure: 502 `ai_failed`; the intake stays saved either way.
- **Answer checking** (`answer.ts`, research R3): items of a layer not in the plan are dropped;
  `also` filtered to plan layers other than the item's; unknown category/question/collection/round
  cleared (a question sets the category when none is given); week numbers outside 1..N dropped;
  readiness targets of unknown layers or categories dropped, round cleared when unknown; counts
  kept for the log.
- **Enforcement** (`enforce.ts`, research R4): per week in order: days → mocks → floor → capacity;
  refuse when overlay minutes > 0 and foundation minutes = 0, or when no item is left in the plan.
- **Reconcile** (`adjust.ts`, research R6): for each overlay anchor `{ name, date }` whose role
  round (same name) now has another date, `delta = weekOf(new) − weekOf(old)`; keyed items move
  `clamp(week + delta, 1, N)` and are appended to the target week; anchors always updated. Runs
  at the start of every read and write inside the queue; anchors and moves are written together
  with one `auto-adjust` line per round whose items moved.
- **Patches and undo** (`patches.ts`, research R5): every plan line holds `before` and `after`
  patches of the same shape `{ plan?, generated?, rules?, items?: [{ id, week, day }] }`. Undo
  checks that the current plan matches `after` (same `generated` stamp, same rules, same item
  positions) and applies `before`; else 409 `overtaken`. Undo of a generation deletes
  `plan.yaml`.
- **Progress** (`progress.ts`, research R7) and **readiness** (`readiness.ts`, research R8): pure
  over `SessionFact[]` from history.
- **View** (`view.ts`): layers named "Foundation" or the role's company (company · title when two
  share a company), role state, next dated round, share = minutes counting toward the layer ÷
  planned minutes, rounded to 5; weeks with planned, available, foundation minutes, flags,
  `current`; coach note = newest not-undone plan change's reason or summary; merged changes.
- **Web**: the intake keeps its state in one reducer-free `useState` of `IntakeForm`; Next checks
  the step with pure `stepErrors(step, form)`; Build posts and shows "Building your plan… this
  can take a few minutes." (`aria-busy`). The plan screen keeps `?layer=` in the address.
  Practice links: `/practice?question=<id>` or `?type=<category>`, plus `role` and `round` for
  overlay items.

## Plan decisions (logged in docs/decisions.md)

- D-175: one plan per library in `plans/main/` (intake.yaml, plan.yaml, changes.jsonl).
- D-176: plan time model: Monday-Sunday weeks from the build week; items carry a week number and
  an optional day; horizon 1-12 weeks.
- D-177: enforcement order and repair-or-reject rule (research R4).
- D-178: change-log patches and the undo rule (research R5); source `rules` added for rule edits.
- D-179: auto-adjust on read (research R6).
- D-180: progress matching (research R7).
- D-181: readiness formula and labels (research R8).
- D-182: `history.facts()` and `inbox.changes()` public methods; the plan reads role rounds with
  `roles.get`.
- D-183: practice prefill from plan links: `?type=`; an explicit question or type from the address
  wins over the round's type hint on first load.

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| `createPlanService` closure grows past 30 lines | It holds the queue, the planner job and the module dependencies used by inner functions that stay ≤ 30 lines | Free functions would thread the same state through every call |
| `IntakeScreen` holds four step components in one file | The steps share one form state and are small | Four files would spread one form's state across modules |
