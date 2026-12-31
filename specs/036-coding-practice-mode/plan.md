# Implementation Plan: Coding practice mode (one-window round and solo problem solving)

**Branch**: `036-coding-practice-mode` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

Build the approved wireframe (D-558). A shared **coding workspace** in the web app (one-row
header slot, two panes with keyboard splitters, problem tabs, an editor that fills its pane, a
console with Tests / Output / Result, a narrow-window tab bar, shortcuts and a `?` list) carries
both screens:

1. the **interview round** (021) rebuilt on it with a compact one-row header (phase stepper that
   never shrinks its pills, phase menu when narrow) and the interviewer docked under the problem;
2. the new **solo mode**: a server module `solo/` that keeps each attempt as a session file
   (`type: solo-coding`, a `solo:` block, D-560) and runs code through 033's container runner,
   a Practice tab "Solve problems", a solving screen at `/solo/:questionId`, a read-only attempt
   view in History, a Trends card, plan credit for coding drills and a "Solve on your own" way in
   from the question page, All options and the coach's pick.

## Technical Context

**Language/Version**: TypeScript strict, Node ≥ 22 (25 here), React 19

**Primary Dependencies**: Hono, zod, yaml, Vite + React, CodeMirror 6 (lazy), react-router; no new
dependency

**Storage**: library files: `sessions/<id>/session.md` (front matter + readable body) and
`solution.<ext>` per language; UI preferences (pane sizes, Solve in, Timer) in `localStorage`

**Testing**: Vitest (unit, component in jsdom, routes via `app.request`), Playwright headless E2E;
fake AI provider; fake runner in route tests; the E2E solo journey runs real containers like 021's

**Target Platform**: local web app on 127.0.0.1

**Project Type**: web application (apps/web, apps/server, packages/shared)

**Performance Goals**: no page scroll at 1280 × 800; list of ~150 problems filtered client side
instantly; the full suite stays under 300 s (today 62 s)

**Constraints**: constitution I-IX; code runs only in containers (D-517); no tailored AI for solo
hints (D-561); the reference solution never reaches the round

**Scale/Scope**: 145 runnable problems, 15 patterns; 2 screens reworked or new, 4 touched (Practice,
question page, History, Trends)

## Constitution Check

| Principle | Check |
|---|---|
| I Spec-first | Spec, clarifications D-559 to D-563 logged; deviations logged in decisions |
| II TDD, fast | Pure logic (splitter, filters, order, status, timer, solo summaries) unit-tested first; routes with fake runner and fake provider; one solo E2E journey plus the reworked round journey; no sleeps |
| III Headless E2E | New screens get Playwright coverage, headless; screenshots added to `e2e/screenshots/screens.ts` |
| IV Files | Each attempt is a session folder in the library; the review prompt is `prompts/grader/solo-review.md`; the reference is read from the repo's reference files |
| V Provider interface | Review uses `forJob('grader').complete` with a zod schema; the screen says what is sent and to which provider; tests use the fake provider |
| VI Suggestions | No inference changes data silently; the review is on request and saved as shown |
| VII Simple, accessible | One primary action per screen (Run tests in the round, Submit in solo); separators, tabs and regions are keyboard and screen-reader accessible; 360 px tab layout; axe on both screens |
| VIII Small modules | `solo/` server module with a public `index.ts`; web `coding/workspace/` and `solo/` modules; functions ≤ 30 lines except where noted below |
| IX Review | analyze, code-review, converge as usual |

Result: pass, with the items in Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/036-coding-practice-mode/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md  contracts/files.md  contracts/ui.md
└── tasks.md
```

### Source Code

```text
packages/shared/src/
  solo.ts            schemas: SoloFrontMatter, SoloAttemptView, SoloProblemsView, requests, review;
                     pure rules: problem status, best, next-problem order, filters, timer, result text
  sessionFile.ts     interview fields optional when `solo` is present (D-560)
  historyApi.ts      HistoryEntry.solo summary; trendsApi.ts SoloTrend card
apps/server/src/
  solo/              file.ts (render/read the attempt), service.ts (problems, attempt lifecycle,
                     run, hint, approach, reference, review), review.ts (grader call), index.ts
  routes/solo.ts     /api/solo/...
  history/           facts.solo, entries.solo, statusOf for solo, type name "Solo coding"
  plan/progress.ts   solved solo attempts count for coding drill items
  trends/compute.ts  soloTrend card
  practice/          export the session store and renderer; refuse solo files as interviews
prompts/grader/solo-review.md
apps/web/src/
  coding/workspace/  Workspace, Splitter (+ pure splitter.ts), Console, PaneTabs, ShortcutsDialog,
                     useWorkspaceSizes, useLayoutMode (narrow / header widths), useShortcuts, useF6
  practice/          CodingLayout on the workspace: RoundHeader (PhaseStepper compact + menu),
                     InterviewerDock; Practice gets the Solve problems tab; SetupForm Coding mode
  solo/              SolveProblems tab, SoloScreen (/solo/:questionId), SoloHeader, ResultPanel,
                     ReviewCard, ReferenceCard, AttemptsTab, SoloAttemptScreen (/history/solo/:id),
                     useSoloAttempt, api.ts, prefs.ts
  history/           solo rows; TrendsPanel solo card
  questionBank/      "Solve on your own"
  picks/             second action on coding drill picks
  voice/VoicePanel   optional Ctrl+Shift+M toggle
e2e/
  coding.spec.ts     reworked round: one window, dock beside editor, splitter keys, header widths
  solo-coding.spec.ts  list → solve → Submit → review → reference → History row → Trends card
  screenshots/screens.ts  live-coding (new layout), live-coding-narrow, solo list, solo solving,
                     solo result with review, solo attempt in History
```

**Structure Decision**: the existing web application layout; one new server module (`solo/`) and
two new web modules (`coding/workspace/`, `solo/`).

## Design notes

- **Solo attempt state** lives in the file, not in memory: every request reads the attempt,
  applies a pure update and writes it back atomically through one queue; only "a run is in
  progress" and "a review is in progress" are kept in memory (refusal 409 `run_busy`). An attempt
  is created by `POST /api/solo/attempts` at the first edit or run (D-559).
- **Problem status, last attempt and best** come from `history.facts()` (each fact gains a `solo`
  summary). The solo service reads facts; plan and Trends read the same facts.
- **The round** keeps every 021/033 behaviour and API; only the web layout changes. `SessionHeader`
  stays for other session types.
- **Header widths**: `useLayoutMode` reads `matchMedia` for `(max-width: 1279px)`,
  `(max-width: 1079px)`, `(max-width: 1023px), (max-height: 639px)`; jsdom without `matchMedia` is
  the wide layout. Pills and buttons get `flex-shrink: 0; white-space: nowrap`; the title is the
  only element that shrinks (ellipsis with the full text in `title`).
- **Reference**: `apps/server/src/coding/reference/<id>.py` is read by the solo service only after
  the attempt has a Submit; the round's code never imports it.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| `SessionFrontMatterSchema` interview fields optional when `solo:` is set (superRefine) | One session layout keeps History, delete, facts and attempts working for solo (D-560) | A separate attempt file type would need a second index, filters and delete path |
| `CodingLayout` (round) composes the workspace with many slots (~60 lines of JSX) | The round passes header, problem tabs, dock and console parts into one layout | Splitting further would only move props between files |
| `SoloScreen` state hook (`useSoloAttempt`) ~80 lines | Create-on-first-edit, saves in order, runs, time clock and view merge must share one queue | Several hooks would need the same refs and queue |
| Practice keeps its own tabs list order; Coach's pick still opens first | Wireframe note 1 of `setup` | — |
