# Implementation Plan: Roles pipeline

**Branch**: `009-roles-pipeline` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Make roles first-class files. A new server module `roles/` reads `roles/<slug>/role.yaml` (zod
schema in shared, errors naming file and field) through a stat-checked in-memory index like 008's
session index, reads `roles/<slug>/timeline.jsonl` on demand (bad lines reported by number), and
writes: create, edit, stage change, note, archive/restore, level suggestion and level
confirmation. Every change is a read-change-write of `role.yaml` (serialized, atomic) plus one
appended timeline line. "Suggest level" makes one `forJob('calibration').complete` call with
prompts from `prompts/calibration/` and a per-request schema whose level is an enum of the role
track's level ids; typed `AiFailure`s come back as a 502 with the plain message and change
nothing. The web app gets a `roles/` module: the Roles board (six stage lanes, cards with a stage
select and pointer drag-and-drop, Show archived), the Add/Edit role form, and the role page with
Overview (Level card with scale steps, evidence, Suggest/Confirm/Change; process; job
description; people; links; notes) and Timeline (events and Add a note), with Research and Prep
tabs as "Coming in" placeholders. A seventh AI job, `calibration`, appears in Settings. Fixture
roles seed the E2E and screenshot libraries.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM

**Primary Dependencies**: existing only: Hono, zod 4, yaml 2, React 19, react-router. Native HTML
drag-and-drop (no library).

**Storage**: library `roles/<slug>/role.yaml` (YAML, rewritten atomically) and
`roles/<slug>/timeline.jsonl` (append-only). The index is an in-memory cache keyed by file stats,
rebuildable from the files.

**Testing**: Vitest. Shared: role file, input, timeline event and calibration schemas. Server:
slugs, role file parse/render round trip, timeline parse (bad lines), level rules (suggest,
confirm, edit clearing), next date, calibration prompt text and answer handling with the fake
provider (success, failure kinds, level off the track), the index against temp folders (add,
edit, remove, invalid, unchanged files not re-read), the service (writes, serialization, no
library), routes in-process. Web: board grouping and card labels (pure), Roles screen (lanes,
stage select, drag and drop, archived), role form (validation, rows), role page (tabs, level
card states, timeline note). E2E (headless, fake provider): `e2e/roles.spec.ts`, one journey.

**Target Platform**: local machine, server on 127.0.0.1

**Project Type**: web application (npm workspaces)

**Performance Goals**: 100 roles load in under 1 s (SC-005): one `readdir` and one `stat` per
role per request; only changed files are re-read.

**Constraints**: one AI call per Suggest; no web tools; functions ≤ 30 lines except Complexity
Tracking; 360 px; suite well under 300 s

**Scale/Scope**: 9 API routes, 3 screens (board, form, role page), 1 AI job, 2 prompt files, 1
fixture set

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-118–D-122), plan decisions (D-123–D-127) logged | Pass |
| II. TDD, targeted, fast | tests first per task; temp folders, fake provider, no sleeps; one E2E journey | Pass |
| III. Headless E2E | `e2e/roles.spec.ts` against the fake provider and a seeded temp library | Pass |
| IV. Files are truth | role.yaml and timeline.jsonl are the only store; schemas validated at load; index rebuilt from stats; prompts are files | Pass |
| V. AI behind interfaces | `forJob('calibration')` only; job row in `config/ai.yaml`; zod-validated output; typed failures, no fallback | Pass |
| VI. Suggestions | the suggestion is stored as suggested with evidence and sources; only the person's Confirm makes it the level; both recorded on the timeline | Pass |
| VII. Simple, accessible UI | one primary action per screen (Add role; Suggest/Confirm on the Level card); stage select beside drag; labeled regions; status messages; 360 px | Pass |
| VIII. Small, modular, typed | new `roles/` modules (server, web) with `index.ts`; AI module unchanged except the job list | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/009-roles-pipeline/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/files.md  contracts/api.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── aiApi.ts              + 'calibration' job ("Level calibration"), default opus-5-5 medium
├── api.ts                + 'ai_failed' error code
├── roles.ts              STAGES, RoleFileSchema, TimelineEventSchema (file side, snake_case)
├── rolesApi.ts           Role, RoleInput, RoleSummary, RoleList, RoleDetail, CalibrationAnswer
└── index.ts              re-exports
config/ai.yaml            + calibration row
prompts/calibration/      system.md, role.md
apps/server/src/
├── questionBank/errors.ts   ErrorStatus + 502
├── roles/
│   ├── index.ts          public: createRoleService, RoleService
│   ├── slug.ts           roleSlug(company, title, taken) (pure)
│   ├── roleFile.ts       readRoleText(text, file) → Role | issue; renderRoleFile(role) (pure)
│   ├── timelineFile.ts   readTimelineText(text, file) → events + issues; eventLine(event) (pure)
│   ├── levels.ts         withSuggestion, withConfirmed, withEdit (pure rules)
│   ├── summary.ts        toSummary(role, slug, scale, today), nextDate (pure)
│   ├── roleIndex.ts      createRoleIndex({ libraryDir }): load() (stat-checked cache)
│   ├── calibration.ts    calibrationPrompts, calibrationSchema(levelIds), suggest(ai, role, scale)
│   └── service.ts        list, get, create, update, setStage, addNote, setArchived, suggestLevel, confirmLevel
├── routes/roles.ts       /api/roles…
└── app.ts                wires the role service
apps/web/src/
├── roles/
│   ├── index.ts          RolesScreen, RoleScreen, RoleFormScreen
│   ├── api.ts            client for contracts/api.md
│   ├── format.ts         stageLabel, levelLine, dateLabel, eventSentence (pure)
│   ├── board.ts          lanesOf(roles) (pure)
│   ├── roleForm.ts       form state ↔ RoleInput, field errors (pure)
│   ├── RolesScreen.tsx  RoleCard.tsx
│   ├── RoleFormScreen.tsx  RowsField.tsx
│   ├── RoleScreen.tsx  OverviewPanel.tsx  LevelCard.tsx  TimelinePanel.tsx
│   └── fixtures.ts       test-only
├── shell/destinations.ts Roles built (milestone null)
├── App.tsx               /roles, /roles/new, /roles/:slug, /roles/:slug/edit
└── styles/base.css       board, lanes, cards, level steps, evidence, timeline
e2e/fixtures/library/roles/<4 fixture roles>/   role.yaml, timeline.jsonl
e2e/fixtures/ai-script.yaml   + calibration/system answer
e2e/roles.spec.ts         one journey
e2e/screenshots/capture.screenshot.ts   + role detail (Roles is captured with the nav screens)
docs/architecture.md      roles module paragraph; calibration job row
```

**Structure Decision**: one server module `roles/` and one web module `roles/`, each with an
`index.ts`. The server module uses only public interfaces: `content/` (scale, roots),
`questionBank/` (`writeFileAtomic`, `writableLibrary`, `serialized`, `BankError`) and `ai/`
(`forJob`, `prompts`, `isAiFailure`).

## Key design points

- **Index** (`roleIndex.ts`): `load()` lists `roles/` (hidden and non-slug names skipped), stats
  each `role.yaml`, reuses the cached parse when `mtimeMs:ctimeMs:size` is unchanged, reads and
  parses otherwise; folders without `role.yaml` are skipped; removed folders leave the cache.
  Invalid files become issues `{ file, field, message }`.
- **Writes** (`service.ts`): one `serialized()` queue for the service. Each change reads the
  role's `role.yaml` from disk (not the cache), applies a pure rule, sets `updated`, renders and
  writes atomically, then appends one timeline line (`appendFile`, creating the file). The slug is
  checked against `ENTITY_ID_PATTERN` and the folder must exist (404 otherwise).
- **Slug** (`slug.ts`): `slugify(company + ' ' + title)` from content, cut to 60 characters at a
  hyphen, `-2`, `-3`… when the folder exists.
- **Level rules** (`levels.ts`, research R3): `level` holds the mapping with `status`
  (`suggested` | `confirmed`); a new AI answer replaces `level` when there is no confirmed level,
  and goes to `suggestion` when there is one. Confirm(levelId) takes the pending candidate
  (`suggestion`, else a suggested `level`): same id → `set_by: ai` with its evidence; another id →
  `set_by: you`, keeping the candidate's evidence for reference; no candidate → `set_by: you`, no
  evidence. Confirming clears `suggestion`. An edit that changes the track drops `level` and
  `suggestion` whose id is not on the new track; a suggestion's `for_level_name` differing from
  the current level name marks it stale in the view.
- **Calibration** (`calibration.ts`): system prompt `calibration/system`, request
  `calibration/role` with company, title, track name, level name (or "not given"), job
  description (or "not given") and the track's levels (`id: Name — summary`). Schema built per
  call: `level` is `z.enum(trackLevelIds)`, `confidence` low/medium/high, `rationale` ≤ 400
  characters, `evidence` 1–6 items `{ source: job_description | level_name | title |
  company_ladder, text ≤ 300 }`. Timeout 120 s. An `AiFailure` becomes `BankError('ai_failed',
  userMessage, 502)` and nothing is written.
- **Next date** (`summary.ts`): the hand-set `next` when present, else the earliest round not
  done with a date on or after today (local), labelled with the round's name.
- **Board** (web): lanes from `STAGES`; cards sorted by next date then company; each card has a
  `<select aria-label="Stage for <company>">` and is `draggable`; lanes accept drops
  (`dataTransfer` carries the slug). The status line announces "Moved <company> to <Stage>".
  Archived roles appear only with "Show archived" (a list below the board with Restore).
- **Role page**: `Tabs` (008) with Overview, Research ("Coming in M6"), Prep ("Coming in M3"),
  Timeline; the tab is kept in `?tab=` so Timeline can be linked. Level card states: none,
  suggesting (busy), suggestion (Confirm / Change), confirmed (Change, Suggest again), failure
  (message + Try again). "Change" shows radio buttons for the track's levels and "Confirm level".
- **Form**: one form for add and edit (`/roles/new`, `/roles/:slug/edit`); rounds, contacts and
  links as repeatable rows with Add/Remove buttons; server field errors shown next to fields.
- **Fixtures**: four roles in `e2e/fixtures/library/roles/` (Northwind interviewing with a
  confirmed level and rounds, Kestrel screening with a confirmed L6 → Staff, Ferrous Pay applied
  with a suggested level, Quillmark closed with a lesson), so Roles and the role page screenshots
  show real data with no AI call.

## Plan decisions (logged in docs/decisions.md)

- D-123: role files use snake_case keys like other content files; the API uses camelCase; the
  folder name is the role's id (no `id` key).
- D-124: the level mapping is stored as `level` (with `status`) plus an optional pending
  `suggestion` used only while a level is confirmed, so a new suggestion never silently replaces
  a confirmed level.
- D-125: the role index is stat-checked on every read, like 008's session index; no watcher.
- D-126: calibration's answer schema is built per request with the track's level ids as an enum,
  so the CLI's structured output can only name a level of that track; anything else is
  `invalid_output`.
- D-127: AI failures on Suggest level return HTTP 502 with code `ai_failed` and the failure's
  plain message; the client shows it with "Try again".

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| `createRoleService` and `createRoleIndex` closures past 30 lines | Each holds shared state (the cache; the write queue, AI job and content handles) used by inner functions that stay ≤ 30 lines | Free functions would thread the queue and handles through every call |
