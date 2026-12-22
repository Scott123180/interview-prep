---
description: "Task list for feature 011-practice-for-role"
---

# Tasks: Practice for a role

**Input**: Design documents from `specs/011-practice-for-role/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: TDD is mandatory (constitution II): in every phase the test tasks come first and must
fail before the implementation tasks that follow. E2E is one headless Playwright journey.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Add the `rounds` seed words (contracts/files.md table) to `content/taxonomy.yaml` and `content/personas/*.md`, and the prompt files `prompts/extraction/themes-system.md`, `prompts/extraction/themes-role.md`, `prompts/interviewer/role-context.md`, with `{{role_context}}` added to `prompts/interviewer/system.md` (variables per contracts/files.md)

## Phase 2: Foundational (shared schemas and pure helpers)

- [X] T002 [P] Write failing tests in `packages/shared/src/phrases.test.ts` for `foldText` and `startsWord` (research R3 fold rule)
- [X] T003 [P] Write failing tests in `packages/shared/src/roleThemes.test.ts` for `ThemeSchema` (data-model.md Theme.name, Theme.keywords, Theme.quote, Theme.setBy), `ThemesFileSchema` (data-model.md RoleThemes.status, RoleThemes.themes, RoleThemes.extractedWith, RoleThemes.extractedAt, RoleThemes.confirmedAt, RoleThemes.jobDescriptionHash, RoleThemes.leftOut), `ThemesAnswerSchema` (data-model.md ThemesAnswer) and `ThemesInputSchema` (data-model.md ThemesInput, unique names)
- [X] T004 [P] Write failing tests in `packages/shared/src/practiceForRole.test.ts` for `roundType`, `roundPersona` (research R4: earliest match, unavailable types reported not chosen) and `upcomingRounds` (not done, today or later or undated, dated first)
- [X] T005 [P] Extend failing tests in `packages/shared/src/practiceApi.test.ts`, `sessionFile.test.ts`, `roles.test.ts`, `historyApi.test.ts`, `content.test.ts` for data-model.md PracticeSetup.role, SessionView.labels.role, Session front matter role/round, TimelineEvent practiced (session, mock, round), HistoryQuery.role, HistoryEntry.role, HistoryEntry.round, HistoryOptions.roles, Category.rounds and Persona rounds
- [X] T006 Implement `packages/shared/src/phrases.ts`; `roleThemes.ts` (data-model.md Theme.name, Theme.keywords, Theme.quote, Theme.setBy; RoleThemes.status, RoleThemes.themes, RoleThemes.extractedWith, RoleThemes.extractedAt, RoleThemes.confirmedAt, RoleThemes.jobDescriptionHash, RoleThemes.leftOut; ThemesAnswer.themes; ThemesInput.themes); `practiceForRole.ts`; and the schema additions in `content.ts` (data-model.md Category.rounds, Persona rounds), `contentApi.ts`, `practiceApi.ts` (data-model.md PracticeSetup.role, SessionView.labels.role), `sessionFile.ts` (data-model.md Session front matter role, round), `roles.ts` (data-model.md TimelineEvent practiced.session, practiced.mock, practiced.round), `rolesApi.ts` (data-model.md RoleDetail.themes, RoleDetail.themesIssue, RoleDetail.themesStale, RoleDetail.extraction), `historyApi.ts` (data-model.md HistoryQuery.role, HistoryEntry.role, HistoryEntry.round, HistoryOptions.roles); re-export from `index.ts`; pass `rounds` through the content API views (`apps/server/src/content/`)
- [X] T007 Update web and server test fixtures that build `RoleDetail`, `HistoryEntry` and `HistoryOptions` (`apps/web/src/roles/fixtures.ts`, `apps/web/src/history/fixtures.ts`, server tests) so the suite is green again

**Checkpoint**: shared contracts in place; `npm run test:changed` green.

## Phase 3: User Story 2 - Job description themes (P1)

**Goal**: extract, show, confirm and edit themes. **Independent test**: fake extraction → suggested themes with quotes → confirm → file holds confirmed themes and `extracted_with`.

- [X] T008 [P] [US2] Write failing tests in `apps/server/src/roles/themesFile.test.ts`: read/render round trip of contracts/files.md `themes.yaml`, errors naming file and field, `jdFingerprint` (D-157)
- [X] T009 [P] [US2] Write failing tests in `apps/server/src/roles/themeExtraction.test.ts`: request text holds only company, title, job description; `checkThemes` keeps exact quotes, drops and counts missing ones, keeps at most 8, none left → `invalid_output` (D-158)
- [X] T010 [US2] Write failing tests in `apps/server/src/roles/service.test.ts` for `extractThemes` (suggested file written with `extracted_with`, `left_out`, hash; no job description → 422 `jobDescription`; AI failure → 502, nothing written), `saveThemes` (confirmed, `set_by` rules, quotes kept only when matching a stored theme), detail `themes`/`themesIssue`/`themesStale`/`extraction`
- [X] T011 [US2] Write failing route tests in `apps/server/src/routes/roles.test.ts` for `POST /api/roles/:slug/themes/extract` and `PUT /api/roles/:slug/themes` (contracts/api.md)
- [X] T012 [US2] Implement `apps/server/src/roles/themesFile.ts`, `themeExtraction.ts`, the service methods and detail fields in `service.ts`, and the routes in `apps/server/src/routes/roles.ts`
- [X] T013 [P] [US2] Write failing tests in `apps/web/src/roles/themesForm.test.ts` (edit state ↔ ThemesInput: comma keywords, blank rows dropped, errors) and `apps/web/src/roles/PrepPanel.test.tsx` for the Themes card states of contracts/ui.md (no JD, none, busy, suggested, confirmed, stale, edit/save, failure, invalid file)
- [X] T014 [US2] Implement `apps/web/src/roles/themesForm.ts`, `ThemesCard.tsx`, `ThemesEditor.tsx`, `PrepPanel.tsx` (Themes card and readiness placeholder) and `api.ts` additions; wire the Prep tab in `RoleScreen.tsx`; styles in `apps/web/src/styles/base.css`

## Phase 4: User Story 1 - Practice for a role (P1)

**Goal**: pick a role in Practice; preselections; session records the role and round. **Independent test**: pick a role → level, type, round preselected; started session file has `role` and `round`.

- [X] T015 [P] [US1] Write failing tests in `apps/web/src/practice/rolePrefill.test.ts` for `applyRole` (confirmed/suggested/no level, type from round, unavailable type kept with a note, persona and pushback hint, General removes the role only)
- [X] T016 [P] [US1] Write failing tests in `apps/web/src/practice/PracticeScreen.test.tsx` for the Practice for group (active roles only, labels), Round select, level notes, privacy line, `?role=&round=` prefill, unknown role/round fallbacks, and that Start sends `role`
- [X] T017 [US1] Write failing tests in `apps/server/src/routes/practice.test.ts`: a role session records `role` and `round` in `session.md`, `GET` restores `setup.role` and `labels.role`; refusals for missing, archived, closed role and unknown round name the field `role`
- [X] T018 [US1] Implement `apps/server/src/practice/roleContext.ts` (resolve the role through `RoleService.get`), the front matter and `fileView` changes in `liveSession.ts` and `sessionView.ts`, the `roles` dependency in `service.ts`, and build roles before practice in `apps/server/src/app.ts`
- [X] T019 [US1] Implement `apps/web/src/practice/rolePrefill.ts`, `PracticeFor.tsx`, the `SetupForm.tsx` and `PracticeScreen.tsx` changes (roles loaded, query prefill) and `api.ts` additions; show "For <Company>" in `SessionHeader.tsx`

## Phase 5: User Story 3 - Questions and interviewer tailored to the role (P1)

**Goal**: theme-weighted order; role context in the interviewer prompt. **Independent test**: tagged question asked first; system prompt holds only role context.

- [X] T020 [P] [US3] Write failing tests in `apps/server/src/practice/themeScore.test.ts` (3/2/1/0 per theme, summed, folded matching) and extend `selection.test.ts` (score first, then never practiced, then shuffle; no themes → unchanged order)
- [X] T021 [P] [US3] Extend failing tests in `apps/server/src/practice/interviewerPrompts.test.ts` for the `role_context` variable (General empty; role block lists company, title, levels, themes, round)
- [X] T022 [US3] Write failing test in `apps/server/src/routes/practice.test.ts`: the system prompt sent for a role session holds the company and confirmed themes and not the job description, notes or contacts; suggested themes are not sent
- [X] T023 [US3] Implement `apps/server/src/practice/themeScore.ts`, theme ordering in `selection.ts`, `role_context` in `interviewerPrompts.ts` and the service wiring

## Phase 6: User Story 4 - Role practice on the role page, timeline and History (P2)

**Goal**: rounds with Practice this round, recent sessions, practiced timeline event, History role filter. **Independent test**: end a role session → Prep tab, timeline, History filtered by role.

- [X] T024 [P] [US4] Write failing tests in `apps/server/src/practice/liveSession.test.ts` for `onEnded` (once, on closing turn and on End) and in `apps/server/src/routes/practice.test.ts` for the `practiced` event (only with an answer; failure to write does not fail the end)
- [X] T025 [P] [US4] Write failing tests in `apps/server/src/roles/service.test.ts` for `recordPractice` (appends one line, leaves `role.yaml` unchanged, 404 for a missing role)
- [X] T026 [P] [US4] Write failing tests in `apps/server/src/history/filter.test.ts`, `entries.test.ts` and `apps/server/src/routes/history.test.ts` for the role filter, entry `role`/`round`, `options.roles` with names from roles
- [X] T027 [US4] Implement `onEnded` in `liveSession.ts`, the service hook, `recordPractice` in `apps/server/src/roles/service.ts`, and the history changes in `apps/server/src/history/` (roles passed in `app.ts`)
- [X] T028 [P] [US4] Write failing tests in `apps/web/src/roles/PrepPanel.test.tsx` (Upcoming rounds with types and links, Practice for link, Recent sessions with signals and See all link, empty states), `apps/web/src/roles/format.test.ts` (practiced sentence) and `apps/web/src/history/HistoryScreen.test.tsx` (Role select, role on rows)
- [X] T029 [US4] Implement `apps/web/src/roles/RoundsCard.tsx`, `RecentSessions.tsx`, the practiced sentence and session link in `format.ts`/`TimelinePanel.tsx`, and the History Role select and row text in `apps/web/src/history/`

## Phase 7: Polish & cross-cutting

- [X] T030 Add fixtures: Northwind `themes.yaml` (confirmed), `role`/`round` on `e2e/fixtures/library/sessions/2026-12-09-behavioral-hiring-manager/session.md`, its `practiced` timeline line; `extraction/themes-system` cases in `e2e/fixtures/ai-script.yaml`; keep `apps/server/src/roles/fixtures.test.ts` green
- [X] T031 Write the headless journey `e2e/practice-for-role.spec.ts` (role with a JD created through the API → Extract → Confirm themes → Practice this round → answer → end → Prep tab, Timeline, History filtered by role; axe check)
- [X] T032 Add the role Prep tab capture (`role-prep`) to `e2e/screenshots/capture.screenshot.ts`
- [X] T033 Update `docs/architecture.md` (practice-for-role paragraph) and the 006 privacy line references; run `npm run test:all`

## Dependencies

- Phase 1 → Phase 2 → US2 (themes data) → US1 → US3 (needs role resolution from US1 and themes from US2) → US4 → Polish.
- Within phases, [P] tasks touch different files.

## Parallel example

- T002, T003, T004, T005 together; T008 and T009 together; T020 and T021 together.

## Implementation strategy

MVP is US2 + US1 (themes and a role-aware setup); US3 makes it tailored; US4 closes the loop.

## Phase 8: Convergence

- [X] T034 Keep the themes editor open with the error when saving fails, and offer "Try again" only after a failed extraction, in `apps/web/src/roles/ThemesCard.tsx`/`ThemesEditor.tsx` with a test in `PrepPanel.test.tsx` per FR-013, FR-015 (partial)
- [X] T035 Make the setup's round match the Round select when "Practice again" names a round that is no longer upcoming, in `apps/web/src/practice/SetupForm.tsx` with a test in `PracticeScreen.test.tsx` per FR-019 (partial)
