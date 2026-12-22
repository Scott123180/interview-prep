# Implementation Plan: System design round

**Branch**: `020-system-design-round` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

A system design round is a 006 practice session whose `type` is `system-design` (the "kind" is the
category; no new session system, D-327). It plans exactly one question, and the live session gets
an optional **design state** (`apps/server/src/practice/design.ts`): the current phase, a timeline of
phase changes in elapsed milliseconds, the latest diagram text, per-answer snapshots, the notes, the
hashes of the diagram text and notes last sent to the interviewer, and the transient suggested
phase. The state is saved in `session.md` front matter (`design:`), the scene in
`sessions/<id>/diagram.excalidraw` and the notes in `sessions/<id>/notes.md`. 006's turn machinery
is reused: design sessions only swap the message builder (system design prompts), the step choice
(`design`, `design-over`, `design-wrap-up`, `close`) and the turn kind (every interviewer reply after
the opening is a follow-up on question 1, `[[END]]` closes only in Wrap-up or after time is up, and
`[[NEXT_PHASE]]` sets the suggested phase).

Pure logic lives in `packages/shared/`: `design.ts` (phases, budgets scaled to the session minutes,
phase usage and states, schemas for the file, the API and the scene) and `diagramText.ts` (the
deterministic, bounded scene → text serializer, research R2). The server serializes on every
diagram save; the browser runs the same serializer for "What the interviewer sees".

Routes: `PUT /api/sessions/:id/design` (scene and/or notes; autosave and the flush before each
answer, D-325), `POST /api/sessions/:id/phase`, `GET /api/sessions/:id/diagram`. Grading: the
seeded `content/rubrics/system-design.yaml` is chosen by 007's rubric rule (id equals the type); the
grading context gains `design` (final diagram text, notes, phases with timebox and time used), the
grader prompt gains a `design` variable (`prompts/grader/design.md`), the grade schema optional
`phases` and `diagramComments`, and the report an optional `design` block shown as Phase review and
Diagram comments.

Web: the Excalidraw component is imported by exactly one module,
`apps/web/src/design/canvas/ExcalidrawCanvas.tsx`, loaded with `React.lazy` (its own chunk). A small
Vite plugin serves Excalidraw's fonts from `node_modules` at `/excalidraw-assets/` in dev and copies
them into the build, and `window.EXCALIDRAW_ASSET_PATH` points there, so no font is fetched from a
CDN (research R1). The live route renders `DesignLayout` (practice module) for design sessions: the
question, the phase tracker, the canvas with its text preview, the notes panel, the interviewer pane
(last turn, full transcript on demand) and 006/016's answer area with voice. History's session page
shows the diagram in view mode (D-323), the notes and the text form; the feedback screen shows the
design review panels.

## Technical Context

**Language/Version**: TypeScript strict, Node.js ≥ 22 (25 on the machine)

**Primary Dependencies**: existing (Hono, React 19, React Router, zod, yaml) plus
`@excalidraw/excalidraw@0.18.1` (MIT) in `apps/web` only

**Storage**: session folder files: `session.md` front matter `design:` (new optional key),
`diagram.excalidraw` (Excalidraw JSON), `notes.md` (Markdown); feedback front matter `design:`

**Testing**: Vitest (serializer and phase logic in shared with fixture scenes; server design state,
prompts, routes with `app.request`; web components with the canvas module mocked), one headless
Playwright journey, FakeProvider (new `{{line:<prefix>}}` echo in scripted replies)

**Target Platform**: local web app (127.0.0.1), works offline

**Project Type**: web application (npm workspaces: apps/server, apps/web, packages/shared)

**Performance Goals**: serialization under 5 ms for 500 elements; the main bundle grows < 5 %

**Constraints**: the canvas library never in the main chunk or in unit tests that do not need it;
no request to other hosts; the diagram text ≤ 4,000 characters (+ a short cut notice); full suite
under 300 s

**Scale/Scope**: one design question per session; scenes up to 5,000 elements / 2 MB

## Constitution Check

| Principle | Check |
|-----------|-------|
| I Spec-first | specify → clarify (D-322–D-326) → plan → tasks → analyze → implement → converge → review |
| II TDD, fast | Tests first per phase; the serializer and phase logic are pure and unit tested with fixture scenes; one E2E journey; FakeProvider; the canvas is mocked in component tests |
| III Headless E2E | One headless journey; drawing goes through a dev-only canvas hook, never a visible window |
| IV Files | Session data stays in the session folder; `notes.md` Markdown; the design state in YAML front matter; the scene in Excalidraw's open JSON format (deviation, see Complexity Tracking and D-328); the scene schema is checked on load and on save, naming the file and field; prompts are files |
| V Providers | Same `interviewer` and `grader` jobs and conversation; only text leaves the machine (never pixels); the notes hint states they are sent |
| VI Suggestions | The interviewer's "move on" is shown and applied only on Move on (D-324) |
| VII UI | One primary action (Send answer); labelled regions; phase buttons name their state; timers are not live-announced every second; columns stack at 360 px |
| VIII Modules | Design state in `practice/design.ts` behind the practice service; web `design/` module exposes `PhaseTracker`, `DiagramPanel`, `NotesPanel`, `DiagramView`, `useDesignBoard`; only `design/canvas/` imports Excalidraw |
| IX Review | analyze, code-review, converge |

Gate: passes. Post-design re-check: passes, with the items in Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/020-system-design-round/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
├── checklists/requirements.md
└── contracts/  files.md  api.md  ui.md
```

### Source Code (repository root)

```text
packages/shared/src/
  design.ts (+ test)           phases, budgets, usage, states, schemas (file, API, scene, requests)
  diagramText.ts (+ test)      scene → text serializer, fixture scenes in diagramText.fixtures.ts
  practiceApi.ts               LATER_TYPES without system-design; SessionView.design
  sessionFile.ts               front matter `design`
  feedback.ts                  GradeSchema.phases/diagramComments; report `design`
apps/server/src/practice/
  design.ts (+ test)           the live design state
  designPrompts.ts (+ test)    system design prompts (system, open, answer, steps, board)
  steps.ts                     designStep, designTurnKind
  markers.ts                   NEXT_PHASE marker
  liveSession.ts / service.ts / store.ts / sessionView.ts / selection.ts   design wiring
apps/server/src/routes/practice.ts (+ test)   design, phase, diagram routes
apps/server/src/feedback/      context design, grader `design` variable, designReview.ts, file body
apps/server/src/ai/fake/provider.ts   `{{line:<prefix>}}` echo
prompts/interviewer/system-design.md, design-open.md, design-answer.md, design-phase.md,
  design-step.md, design-step-over.md, design-step-wrap-up.md, design-diagram.md, design-notes.md
prompts/grader/design.md, session.md (design), system.md (phases and diagram comments)
content/rubrics/system-design.yaml
apps/web/vite.config.ts + apps/web/excalidrawAssets.ts   fonts served and copied locally
apps/web/src/design/
  canvas/assetPath.ts  canvas/ExcalidrawCanvas.tsx   the only Excalidraw importers (lazy chunk)
  LazyCanvas.tsx  DiagramPanel.tsx  PhaseTracker.tsx  NotesPanel.tsx  DiagramView.tsx
  useDesignBoard.ts  phaseClock.ts  api.ts  index.ts  (+ tests, canvas mocked)
apps/web/src/practice/         DesignLayout.tsx, LiveSessionScreen branch, setup default 45 min
apps/web/src/feedback/         DesignReview.tsx panels
apps/web/src/history/          diagram, notes and text form on the session page
apps/web/src/questionBank/     Practice this question for system design
e2e/system-design.spec.ts  e2e/fixtures/ai-script.yaml  e2e/fixtures/library/sessions/<design fixture>
e2e/screenshots/screens.ts
```

**Structure Decision**: the existing web-application layout; one new web module (`design/`), the
server's design state inside the practice module it extends.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|------|------------|--------------------------------------|
| `diagram.excalidraw` is JSON, not Markdown/YAML (constitution IV) | It is Excalidraw's own open format: the scene reopens in excalidraw.com or the editor plugins, and the canvas loads it as is | YAML of thousands of element records is unreadable either way and would need a converter both ways; the readable record of the design is the diagram text in `session.md` (D-328, flagged review) |
| A Vite plugin serving and copying Excalidraw's fonts (14 MB in `node_modules`) | Offline and no CDN (FR-006): Excalidraw fetches fonts from `EXCALIDRAW_ASSET_PATH` and falls back to esm.sh | Copying the fonts into `apps/web/public/` would add 14 MB to git |
| A dev-only canvas hook (`window.__designCanvas`) | E2E must draw shapes headless (task: "prefer its imperative API via a test hook") | Dispatching pointer events on a canvas is slow and brittle; the hook is stripped from builds by `import.meta.env.DEV` |
| `createLiveSession` grows a few design branches (prepare, kind, follow-up count, resume) | Reuse 006's turn machinery instead of a parallel session system (task) | A planner abstraction over both kinds would rewrite 006's tested flow for one new kind |
| `serializeDiagram` is ~150 lines split into small functions in one file | One cohesive pure module with its fixtures | Splitting across files would scatter one algorithm |
| `Live` in `LiveSessionScreen.tsx` (~40 lines) and `ExcalidrawCanvas` (~40 lines) exceed 30 lines | Both are JSX composition: `Live` builds the shared header, answer area and failure notice once and hands them to either layout; the canvas is one Excalidraw element with its props | Splitting them would pass the same ten props through extra components without making either easier to read |
| The canvas wrapper labels Excalidraw's menu button with a MutationObserver | axe reports the icon-only button as serious (`button-name`) and Excalidraw offers no prop for its label | Patching the package would be undone by every upgrade |
