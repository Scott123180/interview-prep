# Implementation Plan: Full loop

**Branch**: `023-full-loop` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

A full loop chains ordinary practice sessions. Nothing about the live session, the round seam
(D-348), grading or History's session record changes in kind: each round is a 006 session of its
type (020's design round and 021's coding round plug in as before), and the session's setup and
front matter gain a small `loop` link (loop id, round number, round count).

A new server module `apps/server/src/loops/` owns one new library file per loop,
`loops/<id>.yaml` (the plan: role, level, length, answer mode, voice and the ordered rounds with
the session each ran as). It checks every round up front through a new `practice.check(setup)`
(the same resolve and question planning as `create`, without allocating a session), saves the
file, starts round 1 through `practice.create`, and starts later rounds on request. The loop view
(rounds with status, signal and score, the next round, the debrief) is derived on read from the
loop file and `history.facts()` (facts gain `signal` and `loop`). Routes: `POST /api/loops`,
`GET /api/loops/:id`, `POST /api/loops/:id/next`.

Shared: `packages/shared/src/loops.ts` holds the schemas, the pure plan builders used by the form
(`roleLoopRounds`, `standardLoopRounds`, research R2-R3), `roundLength` (moved from the web's
`lengthForType`) and the debrief rule `loopDebrief` (D-377). The scale schema gains an optional
`loop:` list per track (D-378), seeded in `content/scale.yaml`.

Web: the Practice form shows a round list (`practice/LoopRounds.tsx`) instead of Interviewer,
Pushback and Questions from when the type is Full loop, and Start loop posts the loop. The live
screen shows "Loop round N of M" and, when a loop round ends, a between-rounds panel
(`practice/LoopEnding.tsx`) instead of jumping to feedback. A new screen `/loops/:id`
(`apps/web/src/loops/LoopScreen.tsx`) lists the rounds, starts the next one, grades the ungraded
ones in turn through 007's grade stream, and shows the debrief. History rows and the session page
link to the loop; the role's rounds card links to "Practice the full loop".

## Technical Context

**Language/Version**: TypeScript strict, Node.js ≥ 22

**Primary Dependencies**: existing only (Hono, React, zod, yaml); no new packages

**Storage**: new `loops/<id>.yaml` in the library (contracts/files.md); `sessions/<id>/session.md`
front matter gains `loop:`; `scale.yaml` tracks gain optional `loop:`

**Testing**: Vitest (shared builders, debrief and schemas; server loop file, service with the fake
provider and a temp library, practice check, route in-process with `app.request`; web components
with mocked fetch), one headless Playwright journey `e2e/full-loop.spec.ts`

**Target Platform**: local web app (127.0.0.1)

**Project Type**: web application (npm workspaces)

**Performance Goals**: loop view answers in well under 1 s (one small file plus 008's cached facts)

**Constraints**: no new AI job or prompt; works at 360 px; full suite < 300 s

**Scale/Scope**: 1 to 8 rounds per loop; one new screen, one form mode, one live panel

## Constitution Check

| Principle | Check |
|-----------|-------|
| I. Spec-first, gated | Spec, clarifications (D-377 to D-381) and this plan precede code; deviations logged |
| II. TDD, fast | Pure builders and the debrief tested first; service against a temp library and the fake provider; one E2E journey of two short rounds |
| III. Headless E2E | `e2e/full-loop.spec.ts` headless against the fake provider and the temp library |
| IV. Files are truth | The loop is a YAML file with a zod schema naming file and field; the view is derived on read; session files carry their link |
| V. AI behind interfaces | No new job; rounds use `interviewer`, grading uses `grader`, both through `forJob` |
| VI. Suggestions not silent changes | The round types and interviewers inferred from names are shown and editable before Start |
| VII. Simple, accessible | One primary action per state (Start loop, Start round N, Grade the loop); round list as labelled selects; 360 px stacks |
| VIII. Small, typed modules | New `loops/` module with `index.ts`; it uses practice, history and roles only through their public services; functions ≤ 30 lines |
| IX. Three checks | analyze, code review, converge |

Post-design re-check: passes. One Complexity Tracking entry (a new library folder).

## Project Structure

### Documentation (this feature)

```text
specs/023-full-loop/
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
├── loops.ts                # FULL_LOOP, LOOP_MAX_ROUNDS, schemas, roleLoopRounds, standardLoopRounds,
│                           # roundLength, loopDebrief, loopRoundLabel
├── content.ts              # TrackDefinitionSchema + loop (StandardLoopRoundSchema)
├── practiceApi.ts          # PracticeSetupSchema + loop (LoopLinkSchema)
├── sessionFile.ts          # SessionFrontMatterSchema + loop; FileLengthSchema exported
└── historyApi.ts           # HistoryEntry + loop

content/scale.yaml          # standard EM and IC loops (D-378)

apps/server/src/
├── practice/service.ts     # check(setup); create(setup) keeps setup.loop
├── practice/liveSession.ts # front matter loop
├── practice/sessionView.ts # setup.loop from the file
├── routes/practice.ts      # POST /sessions refuses `loop`
├── history/facts.ts        # SessionFact + signal, loop
├── history/entries.ts      # HistoryEntry.loop
├── loops/
│   ├── file.ts             # read/write/allocate loops/<id>.yaml
│   ├── view.ts             # loopView(file, facts, names): rounds, next, running, debrief
│   ├── service.ts          # createLoopService({ content, practice, history, roles, now })
│   └── index.ts
├── routes/loops.ts         # POST /loops, GET /loops/:id, POST /loops/:id/next
└── app.ts                  # wiring (after history)

apps/web/src/
├── practice/setupForm.ts   # Full loop available; default 45 min; lengthForType → roundLength
├── practice/rolePrefill.ts # a role on Full loop keeps the type
├── practice/LoopRounds.tsx # the round list (type, interviewer, left out)
├── practice/SetupForm.tsx  # loop mode, Start loop
├── practice/LoopEnding.tsx # between-rounds panel
├── practice/LiveSessionScreen.tsx, SessionHeader.tsx  # loop tag; End keeps the panel
├── practice/api.ts         # createLoop, getLoop, startNextRound
├── loops/LoopScreen.tsx    # /loops/:id
├── loops/useGradeLoop.ts   # grade rounds in turn
├── history/SessionList.tsx, SessionScreen.tsx  # loop label and link
├── roles/RoundsCard.tsx    # Practice the full loop
└── App.tsx                 # route

e2e/full-loop.spec.ts
e2e/screenshots/screens.ts  # loop page gate screenshot
```

**Structure Decision**: a new server module, because a loop spans practice (starting rounds),
history (their state and reports) and roles, and practice must not depend on history (history
already depends on practice).

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected |
|------|-----------|-----------------------------|
| New library folder `loops/` (architecture lists roles, inbox, plans, sessions, stories, collections) | The loop plan (rounds not yet started) must survive a reload and a restart, and the loop page needs one stable record | Copying the plan into every round's session file duplicates it and leaves rounds not yet started nowhere authoritative |
