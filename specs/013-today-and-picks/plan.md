# Implementation Plan: Today and the coach's pick

**Branch**: `013-today-and-picks` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

A new server module `apps/server/src/picks/` computes the coach's pick. It reads 012's plan view
(`PlanService.view()`: current week, item states already matched to sessions, readiness labels,
layer role states, rules), the roles (`list`, `get` for rounds), the session facts
(`HistoryService.facts()`, extended with each report's dimension scores) and the content
snapshot, and turns them into candidates from four sources (current-week plan items, upcoming
rounds in 14 days, weak dimensions, never-practiced questions in weak categories). Pure functions
score each candidate with named parts (research R2), merge candidates with the same Practice
prefill, and write template reasons. The top three are worded by one `forJob('coach').complete`
call (prompts `coach/picks-system`, `coach/picks`; the answer may reorder them) and saved to
`plans/main/picks.yaml` with the day, a 16-hex fingerprint of the inputs, scores, parts, reasons
and how they were worded. Reads never call the AI: an out-of-date file means the deterministic
pick is answered with template reasons and `wording: 'pending'`; the screen then posts a refresh,
which runs one shared (single-flight) AI call. AI failures save the template wording with a note.
"Not today" adds the key to the file's set-aside list for the day.

A second module `apps/server/src/today/` answers the Today view: greeting facts, this week's
progress and today's items from the plan view, upcoming rounds with the weakest readiness label
of the role's rows (a shared helper over 012's labels), the newest session from
`HistoryService.list`, new inbox items from `Inbox.view`, and nudges (no plan, unconfirmed
level). The web app gets `/today` (replacing the placeholder), a `picks/` web module (hook and
cards) used by Today and by Practice's Coach's pick tab, readiness labels on the Roles board cards
and a foundation line, and Practice opening on Coach's pick when a plan exists.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM

**Primary Dependencies**: existing only (Hono, zod 4, yaml 2, React 19, react-router)

**Storage**: library `plans/main/picks.yaml`, rewritten atomically (`writeFileAtomic`) through one
queue. Reads the plan, roles, sessions and inbox only through their modules' public interfaces.

**Testing**: Vitest. Shared: picks file schema, `weakestReadiness`, `practiceParams`. Server
(pure): each candidate source, every score part, merge and order, template reasons, fingerprint,
coach request rendering and answer check, with fixtures for states (no plan, plan with today's
item, overdue item, round tomorrow, weak dimension, weak category, floor below, everything set
aside, later types, closed roles). Service with the fake provider: wording saved, cache reused
without an AI call, new day and new session refresh, failure keeps template reasons, invalid
answer, reorder, not today, single flight. Today service and routes in-process. Web: Today
screen, pick cards, Practice tab default, Roles card labels with the fake API. E2E: plan.spec's
journey gains the Today pick path and a no-plan nudge test (serial in that file). Screenshots:
Today and Practice's Coach's pick with the fixture plan.

**Target Platform**: local web app (Chrome/Firefox/Safari current), server on 127.0.0.1

**Project Type**: web application (npm workspaces `apps/web`, `apps/server`, `packages/shared`)

**Performance Goals**: Today and the pick tab render from files in well under 1 s; the AI call is
never on the read path.

**Constraints**: one `coach` call per refresh, only on a new day or new finished/graded session;
no provider fallback; files are the source of truth; 360 px layout.

**Scale/Scope**: a plan with up to 12 weeks × 20 items, tens of roles, hundreds of sessions and
questions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|-----------|-------|--------|
| I. Spec-first | Spec, clarifications (D-190–D-194), plan, tasks before code | Pass |
| II. TDD, fast | Pure scoring with fixture tests first; fake provider; no sleeps; E2E added to an existing journey | Pass |
| III. Headless E2E | Existing headless config; journeys in `e2e/plan.spec.ts` | Pass |
| IV. Files | `plans/main/picks.yaml` is readable YAML with a schema; rebuildable (deleting it only costs a new wording); prompts in `prompts/coach/` | Pass |
| V. AI behind interfaces | `forJob('coach').complete` with a zod schema; failure is shown, never another provider; the card names the coach AI and what is sent | Pass |
| VI. Suggestions | Reasons state their facts; nothing in the plan changes; Not today is the person's own choice for one day | Pass |
| VII. Simple UI | Today's one primary action is Start (or Get started); labels with numbers on press; 360 px | Pass |
| VIII. Small modules | `picks/` and `today/` expose `index.ts`; they use plan, roles, history, inbox only through public interfaces; functions ≤ 30 lines | Pass |
| IX. Review | analyze, code review, converge | Pass |

Post-design re-check: Pass. No violations.

## Project Structure

### Documentation (this feature)

```text
specs/013-today-and-picks/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md
│   ├── files.md
│   └── ui.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── picks.ts               # picks file schema, PickView/PicksView/TodayView API schemas, inputs
├── planApi.ts             # + weakestReadiness (concern order over 012's labels)
└── practiceLinks.ts       # practiceParams: the Practice prefill of a plan item or pick (moved rule of web plan/links.ts)

apps/server/src/
├── history/facts.ts       # SessionFact gains `dimensions: { id, name, score }[]`
├── picks/
│   ├── index.ts           # createPickService, upcomingRounds14, types
│   ├── context.ts         # load the inputs through public interfaces
│   ├── candidates.ts      # the four sources → Candidate[]
│   ├── score.ts           # score parts, merge, order
│   ├── reasons.ts         # template reasons
│   ├── wording.ts         # coach request, answer schema and check
│   ├── file.ts            # picks.yaml read/render, fingerprint
│   ├── view.ts            # saved file + ranking → PicksView
│   ├── service.ts         # view, refresh (single flight), notToday
│   └── testing.ts         # fixture builders
├── today/
│   ├── index.ts
│   ├── view.ts            # pure: TodayView from plan view, roles, history entry, inbox count
│   └── service.ts
└── routes/picks.ts, routes/today.ts

prompts/coach/picks-system.md, prompts/coach/picks.md

apps/web/src/
├── picks/                 # usePicks hook, PickCard, PickCards, api, format; index.ts
├── today/                 # TodayScreen and sections; index.ts
├── practice/PracticeScreen.tsx   # Coach's pick tab, default tab
├── roles/RolesScreen.tsx, RoleCard.tsx   # readiness labels, foundation line
├── plan/links.ts          # uses shared practiceParams
├── plan/index.ts          # + ReadinessRows export
└── shell/destinations.ts, App.tsx  # Today built

e2e/plan.spec.ts           # + no-plan nudge test, Today pick in the journey (serial)
e2e/fixtures/ai-script.yaml   # + coach/picks-system answers
e2e/screenshots/capture.screenshot.ts  # + Practice Coach's pick (Today is a nav screen)
```

**Structure Decision**: two new server modules beside `plan/` (the pick is used by Today and
Practice; Today aggregates several modules and owns no file) and two new web modules. The plan
module is not changed except through its public `view()`.

## Complexity Tracking

No constitution violations.
