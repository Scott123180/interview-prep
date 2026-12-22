---
description: "Task list for 009-roles-pipeline"
---

# Tasks: Roles pipeline

**Input**: Design documents from `specs/009-roles-pipeline/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: TDD is required by the constitution (II). In every phase the test tasks come first and
must fail before the implementation tasks that follow them. The E2E spec is headless Playwright
against the fake provider and the seeded fixture library.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Add the `calibration` job ("Level calibration", default `claude-opus-5-5` / `medium`) to `AI_JOBS`, `JOB_LABELS`, `DEFAULT_JOB_SETTINGS` in `packages/shared/src/aiApi.ts` and its row to `config/ai.yaml`; update the job-count expectations in `packages/shared/src/aiApi.test.ts`, `apps/server/src/ai/view.test.ts`, `apps/server/src/routes/ai.test.ts`, `apps/web/src/settings/AiSection.test.tsx` (test first: the shared test lists seven jobs)
- [X] T002 [P] Add `ai_failed` to `ApiErrorCodes` in `packages/shared/src/api.ts` and `502` to `ErrorStatus` in `apps/server/src/questionBank/errors.ts`
- [X] T003 [P] Write the fixture roles `e2e/fixtures/library/roles/` (four folders with `role.yaml` and `timeline.jsonl`) per contracts/files.md, and the `calibration/system` answer in `e2e/fixtures/ai-script.yaml`

## Phase 2: Foundational (schemas, files, index, service skeleton)

- [X] T004 [P] Test (shared): `RoleFileSchema` accepts the contracts/files.md example, defaults (stage researching, lists empty, archived false), rejects a bad track, stage, evidence source, link URL and over-long fields with the field path; `TimelineEventSchema` accepts every kind and rejects unknown kinds; `RoleInputSchema` trims, turns empty strings into absent, enforces limits, in `packages/shared/src/roles.test.ts` (data-model.md Role.company, Role.title, Role.track, Role.levelName, Role.stage, Role.applied, Role.next, Role.rounds, Role.contacts, Role.links, Role.jobDescription, Role.notes, Role.lesson, Role.archived; LevelMapping.status, LevelMapping.setBy; LevelSuggestion.confidence, LevelSuggestion.evidence; TimelineEvent.kind)
- [X] T005 Implement `packages/shared/src/roles.ts` (file schemas, `STAGES`, `STAGE_LABELS`, `EVIDENCE_SOURCES`) and `packages/shared/src/rolesApi.ts` (Role, RoleInput, RoleSummary, RoleList, RoleDetail, `calibrationAnswerSchema(levelIds)`), export both from `packages/shared/src/index.ts` (data-model.md Role.company, Role.title, Role.track, Role.levelName, Role.level, Role.suggestion, Role.stage, Role.applied, Role.next, Role.rounds, Role.contacts, Role.links, Role.jobDescription, Role.notes, Role.lesson, Role.archived, Role.created, Role.updated; LevelSuggestion.id, LevelSuggestion.confidence, LevelSuggestion.rationale, LevelSuggestion.evidence, LevelSuggestion.forLevelName, LevelSuggestion.at; LevelMapping.status, LevelMapping.setBy, LevelMapping.confirmedAt; TimelineEvent.at, TimelineEvent.kind; RoleSummary.slug, RoleSummary.level, RoleSummary.next, RoleSummary.lesson, RoleSummary.archived; RoleList.roles, RoleList.issues, RoleList.library; RoleDetail.role, RoleDetail.file, RoleDetail.timeline, RoleDetail.timelineIssues, RoleDetail.track, RoleDetail.stale, RoleDetail.calibration; CalibrationAnswer)
- [X] T006 [P] Test (server): `roleSlug` from company and title, ≤ 60 characters cut at a hyphen, `-2`/`-3` when taken, in `apps/server/src/roles/slug.test.ts` (data-model.md Role.slug)
- [X] T007 [P] Test (server): `readRoleText` maps snake_case to the Role, reports YAML and schema errors as `{ file, field, message }`; `renderRoleFile` round-trips through `readRoleText` and omits empty optional keys, in `apps/server/src/roles/roleFile.test.ts`
- [X] T008 [P] Test (server): `readTimelineText` reads events, skips blank lines, reports bad JSON and invalid events as `line <n>`; `eventLine` renders one JSON line, in `apps/server/src/roles/timelineFile.test.ts` (data-model.md TimelineEvent.at, TimelineEvent.kind)
- [X] T009 [P] Test (server): `createRoleIndex().load()` lists valid role folders, skips hidden, non-slug and role-less folders, reports invalid `role.yaml`, picks up an edited file and a removed folder on the next load, does not re-read unchanged files; no library → empty, in `apps/server/src/roles/roleIndex.test.ts`
- [X] T010 [P] Test (server): the fixture roles in `e2e/fixtures/library/roles/` load with no issues and their levels are on the built-in scale, in `apps/server/src/roles/fixtures.test.ts`
- [X] T011 Implement `apps/server/src/roles/slug.ts` (data-model.md Role.slug), `roleFile.ts`, `timelineFile.ts`, `roleIndex.ts` (research R1, R2)

## Phase 3: User Story 1 - Add roles and see them as a pipeline (P1) MVP

**Goal**: Add a role through a form; Roles shows six stage lanes with cards.

**Independent test**: empty library, add two roles in different stages, check cards, lanes and files.

- [X] T012 [P] [US1] Test (server): `toSummary` gives the level name from the scale (null when unknown), status, pending flag; `nextDate` prefers the hand-set next, else the earliest undone round on or after today, in `apps/server/src/roles/summary.test.ts` (data-model.md RoleSummary.level, RoleSummary.next, Role.next, Role.rounds)
- [X] T013 [P] [US1] Test (server): routes `GET /api/roles` (roles, issues, `library`), `POST /api/roles` (201, writes `role.yaml` and a `created` line, numbered slug for a duplicate, 422 with fields for missing company/title/track, 409 `no_library`), `GET /api/roles/:slug` (detail with track levels; 404 unknown or malformed slug), in `apps/server/src/routes/roles.test.ts`
- [X] T014 [P] [US1] Test (web): `lanesOf` groups active roles by stage in STAGES order, sorted by next date then company, excludes archived; `levelLine` renders "M2 → Senior EM ✓", "EM II → Senior EM · unconfirmed", "L6", "", in `apps/web/src/roles/board.test.ts` and `apps/web/src/roles/format.test.ts`
- [X] T015 [P] [US1] Test (web): Roles screen shows six labelled lanes with counts, cards (company link, title, level line, next date), "None yet", the empty hint, the issues notice, header counts, router-state status, and the no-library state, in `apps/web/src/roles/RolesScreen.test.tsx`
- [X] T016 [P] [US1] Test (web): role form maps state ↔ `RoleInput` (rows dropped when blank), Add role validates required fields, adds and removes rows, shows server field errors, and navigates to the role page on save, in `apps/web/src/roles/roleForm.test.ts` and `apps/web/src/roles/RoleFormScreen.test.tsx`
- [X] T017 [US1] Implement `apps/server/src/roles/summary.ts`, `apps/server/src/roles/service.ts` (`list`, `get`, `create`) and `apps/server/src/roles/index.ts`; `apps/server/src/routes/roles.ts`; wire in `apps/server/src/app.ts` (data-model.md RoleSummary.slug, RoleSummary.level, RoleSummary.next, RoleSummary.lesson, RoleSummary.archived; RoleList.roles, RoleList.issues, RoleList.library; RoleDetail.role, RoleDetail.file, RoleDetail.timeline, RoleDetail.timelineIssues, RoleDetail.track, RoleDetail.calibration)
- [X] T018 [P] [US1] Implement `apps/web/src/roles/format.ts`, `board.ts`, `roleForm.ts`
- [X] T019 [US1] Implement `apps/web/src/roles/api.ts`, `RoleCard.tsx`, `RolesScreen.tsx`, `RowsField.tsx`, `RoleFormScreen.tsx`, a minimal `RoleScreen.tsx` (header and tabs), `index.ts`; routes `/roles`, `/roles/new`, `/roles/:slug`, `/roles/:slug/edit` in `apps/web/src/App.tsx`; Roles built in `apps/web/src/shell/destinations.ts` (update `destinations.test.ts`); styles in `apps/web/src/styles/base.css`

## Phase 4: User Story 2 - Move a role through the stages (P1)

**Goal**: Stage select and drag-and-drop change the stage and append a timeline event.

**Independent test**: keyboard-only move Applied → Screening; check lane, `role.yaml`, timeline.

- [X] T020 [P] [US2] Test (server): `PUT /api/roles/:slug/stage` writes the stage, appends `{ kind: stage, from, to }`, writes nothing when unchanged, 422 for an unknown stage; the change starts from the file on disk (a hand edit made after the last list is kept), in `apps/server/src/routes/roles.test.ts` (data-model.md Role.stage, TimelineEvent.kind)
- [X] T021 [P] [US2] Test (web): choosing a stage in a card's select calls the API, moves the card and announces "Moved <company> to <Stage>"; dropping a dragged card on a lane does the same; a failure shows the message and leaves the card, in `apps/web/src/roles/RolesScreen.test.tsx`
- [X] T022 [US2] Implement `setStage` in `apps/server/src/roles/service.ts` and its route in `apps/server/src/routes/roles.ts`
- [X] T023 [US2] Implement the stage select and drag-and-drop in `apps/web/src/roles/RoleCard.tsx` and `RolesScreen.tsx` (research R6); closed cards dimmed with the lesson

## Phase 5: User Story 3 - Read and keep a role's timeline (P1)

**Goal**: The Timeline tab lists events oldest first and adds notes.

**Independent test**: create, move twice, add a note → four events in order; four lines in the file.

- [X] T024 [P] [US3] Test (server): `POST /api/roles/:slug/notes` appends a note (trimmed), 422 for blank or > 2,000 characters; `GET /api/roles/:slug` returns events oldest first and timeline issues, in `apps/server/src/routes/roles.test.ts` (data-model.md TimelineEvent.*)
- [X] T025 [P] [US3] Test (web): `eventSentence` for every kind with level names from the track, in `apps/web/src/roles/format.test.ts`; the Timeline tab lists events with dates, adds a note and shows it, ignores a blank note, shows "No events yet" and the issues notice; Research and Prep tabs show their "Coming in" text; `?tab=timeline` opens Timeline; an unknown slug shows "Role not found" with a link back to Roles, in `apps/web/src/roles/RoleScreen.test.tsx`
- [X] T026 [US3] Implement `addNote` in `apps/server/src/roles/service.ts` and its route
- [X] T027 [US3] Implement `apps/web/src/roles/TimelinePanel.tsx` and the tabs in `RoleScreen.tsx`

## Phase 6: User Story 4 - Calibrate the level (P1)

**Goal**: Suggest level (one AI call), show evidence, confirm or change; typed failures.

**Independent test**: fake answer Senior EM / high / two evidence items → suggestion → Confirm → file and timeline.

- [X] T028 [P] [US4] Test (server): `withSuggestion` / `withConfirmed` / `withEdit` follow every transition of data-model.md (LevelMapping state transitions), keep evidence on a changed level, clear `suggestion` on confirm, drop off-track levels on a track change; `isStale`, in `apps/server/src/roles/levels.test.ts` (data-model.md LevelMapping.status, LevelMapping.setBy, LevelMapping.confirmedAt, LevelSuggestion.forLevelName, RoleDetail.stale)
- [X] T029 [P] [US4] Test (server): the calibration request text holds company, title, track name, level name or "not given", job description or "not given", and every level of the track with its summary and nothing about other roles; `suggestLevel` with the fake provider returns the answer for `calibration/system`, uses the `calibration` job, and a scripted failure or an off-track level becomes an `AiFailure`, in `apps/server/src/roles/calibration.test.ts` (data-model.md CalibrationAnswer)
- [X] T030 [P] [US4] Test (server): `POST /api/roles/:slug/level/suggest` stores the suggestion (as `level` when none is confirmed, as `suggestion` when one is) and appends `level-suggested`; a scripted failure answers 502 `ai_failed` with the plain message and leaves both files unchanged; `PUT /api/roles/:slug/level` confirms (same id → `set_by: ai`, other id → `you`), appends `level-confirmed`, 422 for a level off the track, in `apps/server/src/routes/roles.test.ts`
- [X] T031 [P] [US4] Test (shared/prompts): `prompts/calibration/system.md` and `role.md` load with job `calibration` and the declared variables, in `apps/server/src/roles/calibration.test.ts`
- [X] T032 [P] [US4] Test (web): Level card states: not set (Suggest level, Set level), busy, suggestion with confidence, rationale and evidence with sources (Confirm <Level>, Change), confirmed with effect line (Change, Suggest again), pending suggestion beside a confirmed level, stale warning, failure with Try again, Change → radio group → Confirm level; the scale steps mark the level with `aria-current`; a stored level id missing from the scale shows as unknown and asks to pick again; the privacy line names the provider, in `apps/web/src/roles/LevelCard.test.tsx`
- [X] T033 [US4] Write `prompts/calibration/system.md` and `prompts/calibration/role.md` (contracts/files.md)
- [X] T034 [US4] Implement `apps/server/src/roles/levels.ts` and `apps/server/src/roles/calibration.ts` (research R4, R5; 120 s limit); `suggestLevel` and `confirmLevel` in `service.ts` and their routes (D-127) (data-model.md LevelMapping.status, LevelMapping.setBy, LevelMapping.confirmedAt, LevelSuggestion.forLevelName, RoleDetail.stale, RoleDetail.calibration)
- [X] T035 [US4] Implement `apps/web/src/roles/LevelCard.tsx` and place it in `apps/web/src/roles/OverviewPanel.tsx`

## Phase 7: User Story 5 - Details, edit and archive (P2)

**Goal**: Overview shows process, job description, people, links, notes; edit and archive/restore.

**Independent test**: edit title, add a round and a contact; archive → gone from board → Show archived → Restore.

- [X] T036 [P] [US5] Test (server): `PUT /api/roles/:slug` rewrites the file keeping slug, level (unless the track changed it away), `created` and `archived`, appends `edited` with the changed field names (none when nothing changed); `PUT /api/roles/:slug/archived` sets the flag and appends `archived` / `restored`, in `apps/server/src/routes/roles.test.ts` (data-model.md Role.archived, Role.updated)
- [X] T037 [P] [US5] Test (web): Overview shows rounds by date with done marks, job description, people, links (external), notes, each empty state with "Edit details"; Edit opens the prefilled form and saves with PUT; Archive asks inline, then returns to Roles with a status; an archived role page offers Restore; Roles "Show archived (k)" lists archived roles with Restore, in `apps/web/src/roles/RoleScreen.test.tsx`, `RoleFormScreen.test.tsx`, `RolesScreen.test.tsx`
- [X] T038 [US5] Implement `update` and `setArchived` in `apps/server/src/roles/service.ts` and their routes
- [X] T039 [US5] Implement the rest of `apps/web/src/roles/OverviewPanel.tsx`, edit mode of `RoleFormScreen.tsx`, Archive/Restore on `RoleScreen.tsx`, Show archived on `RolesScreen.tsx`

## Phase 8: User Story 6 - Roles follow the files (P2)

**Goal**: Hand edits, added and removed folders and bad files show on the next load.

**Independent test**: hand-edit a stage, add a folder, break a third; reload.

- [X] T040 [P] [US6] Test (server): through the routes, a hand-edited `role.yaml` shows on the next `GET /api/roles`, an added folder appears, a removed one disappears, an invalid file is listed in `issues` and left off, a bad timeline line is reported with its number, in `apps/server/src/routes/roles.test.ts`
- [X] T041 [US6] Fix whatever T040 finds in `apps/server/src/roles/roleIndex.ts` / `service.ts`

## Phase 9: Polish and cross-cutting

- [X] T042 [P] E2E (headless): `e2e/roles.spec.ts` one journey: Add role → Stage select to Applied → role page Timeline shows the move → Overview Suggest level (fake) → evidence visible → Confirm → back on Roles the card shows ✓; axe has no serious issues on Roles and the role page
- [X] T043 [P] Add the role page (`/roles/northwind-robotics-senior-em-autonomy-platform`) to `e2e/screenshots/capture.screenshot.ts`
- [X] T044 [P] Update `docs/architecture.md` (roles module paragraph; `calibration` row in the model table) and the Settings AI table text if it lists jobs
- [X] T045 Run `npm run test:all`; profile if slow; zero skipped tests

## Phase 10: Convergence

- [X] T046 Send the computed next date (hand-set, else the earliest open round) as `next` in `RoleDetail` and show it in the role page header, with tests in `apps/server/src/routes/roles.test.ts` and `apps/web/src/roles/RoleScreen.test.tsx`, per FR-012 / US5-AC3 (partial)
- [X] T047 Say on the Level card that a suggestion rests on the title alone when the role has no level name and no job description, with a test in `apps/web/src/roles/LevelCard.test.tsx`, per spec Edge Cases (partial)
