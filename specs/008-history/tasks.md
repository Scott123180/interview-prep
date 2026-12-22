---
description: "Task list for 008-history"
---

# Tasks: History

**Input**: Design documents from `specs/008-history/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: TDD is required by the constitution (II). In every phase the test tasks come first and
must fail before the implementation tasks that follow them. E2E specs are headless Playwright
against the fake provider and the seeded fixture library.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Export `readFeedbackText`, `FEEDBACK_FILE` and `FeedbackRead` from `apps/server/src/feedback/index.ts`; export `SessionFacts` and `screenTitle` from `apps/web/src/feedback/index.ts`
- [X] T002 [P] Write the fixture library `e2e/fixtures/library/sessions/` (four folders with `session.md`, `scratchpad.md` and two `feedback.md`) per contracts/files.md

## Phase 2: Foundational (shared schemas, text folding, session index)

- [X] T003 [P] Test (shared): `HistoryQuerySchema` keeps valid values and drops a malformed `grading`, `from`, `to`; cuts `q` to 200; `HistoryListSchema`, `AttemptListSchema`, `SessionDeletedSchema` accept valid shapes, in `packages/shared/src/historyApi.test.ts` (data-model.md HistoryQuery.type, HistoryQuery.subcategory, HistoryQuery.persona, HistoryQuery.grading, HistoryQuery.from, HistoryQuery.to, HistoryQuery.q; HistoryEntry.*; HistoryList.*; Attempt.*; SessionDeleted)
- [X] T004 Implement `packages/shared/src/historyApi.ts` and export it from `packages/shared/src/index.ts` (data-model.md HistoryQuery.type, HistoryQuery.subcategory, HistoryQuery.persona, HistoryQuery.grading, HistoryQuery.from, HistoryQuery.to, HistoryQuery.q; HistoryEntry.id, HistoryEntry.startedAt, HistoryEntry.endedAt, HistoryEntry.status, HistoryEntry.type, HistoryEntry.level, HistoryEntry.persona, HistoryEntry.questionCount, HistoryEntry.durationMs, HistoryEntry.report, HistoryEntry.match; SearchMatch.text, SearchMatch.marks; HistoryList.sessions, HistoryList.total, HistoryList.options, HistoryList.issues, HistoryList.library; Attempt.sessionId, Attempt.number, Attempt.title, Attempt.startedAt, Attempt.status, Attempt.type, Attempt.level, Attempt.persona, Attempt.report, Attempt.entries, Attempt.review; AttemptList; SessionDeleted)
- [X] T005 [P] Test (server): `foldText` keeps the length and folds case and accents; `searchTerms` splits on non-letters and drops empties, in `apps/server/src/history/fold.test.ts`
- [X] T006 [P] Test (server): `createSessionIndex(content).load()` lists valid folders, skips hidden, non-id and session-less folders, reports an invalid `session.md` as an issue, reads `feedback.md` (ready, invalid, none), picks up an edited file and a removed folder on the next load, and does not re-read unchanged files; no library → empty, in `apps/server/src/history/sessionIndex.test.ts` (data-model.md IndexedSession)
- [X] T007 [P] Test (server): the fixture library in `e2e/fixtures/library/` loads with no issues against the built-in content and both reports are ready, in `apps/server/src/history/fixtures.test.ts`
- [X] T008 Implement `apps/server/src/history/fold.ts`
- [X] T009 Implement `apps/server/src/history/sessionIndex.ts` (stat-key cache, research R1; search text and folded copy per data-model.md IndexedSession)

## Phase 3: User Story 1 - Browse every past session by week (P1) MVP

**Goal**: History lists every session newest first, grouped by week, with each row's facts.

**Independent test**: three seeded folders from different weeks; check headings, order, row fields.

- [X] T010 [P] [US1] Test (server): `toEntry` builds labels from the content (id when gone), status (`active` only when running, else `interrupted`), duration, question count and report state/signal; `listOptions` gives present types, subcategories and personas in taxonomy order, in `apps/server/src/history/entries.test.ts` (data-model.md HistoryEntry.type, HistoryEntry.level, HistoryEntry.persona, HistoryEntry.status, HistoryEntry.durationMs, HistoryEntry.questionCount, HistoryEntry.report, HistoryList.options)
- [X] T011 [P] [US1] Test (server): `GET /api/history` returns sessions newest first with total, options, issues and `library`; no library → empty with `library: false`, in `apps/server/src/routes/history.test.ts`
- [X] T012 [P] [US1] Test (web): `groupByWeek` (Monday start, local time) and labels "This week", "Last week", "Week of Nov 30", year when not current; `durationLabel`, `dayLabel`, `signalLabel`, `statusLabel`, in `apps/web/src/history/weeks.test.ts` and `apps/web/src/history/format.test.ts`
- [X] T013 [P] [US1] Test (web): History screen shows week headings and row facts, "Not graded", status instead of duration, the empty states (no sessions → Practice; no library → Settings), issues notice, router-state status message, and the Trends tab placeholder, in `apps/web/src/history/HistoryScreen.test.tsx`
- [X] T014 [US1] Implement `apps/server/src/history/entries.ts` (`toEntry`, `listOptions`) (data-model.md HistoryEntry.id, HistoryEntry.startedAt, HistoryEntry.endedAt, HistoryEntry.status, HistoryEntry.type, HistoryEntry.level, HistoryEntry.persona, HistoryEntry.questionCount, HistoryEntry.durationMs, HistoryEntry.report, HistoryList.options)
- [X] T015 [US1] Add `isRunning(id)` to the practice service in `apps/server/src/practice/service.ts`
- [X] T016 [US1] Implement `apps/server/src/history/service.ts` (`list` without filters yet) and `apps/server/src/history/index.ts`; add `apps/server/src/routes/history.ts` (`GET /history`) and wire it in `apps/server/src/app.ts`
- [X] T017 [P] [US1] Implement `apps/web/src/history/weeks.ts` and `apps/web/src/history/format.ts`
- [X] T018 [US1] Implement `apps/web/src/history/api.ts`, `SessionList.tsx`, `HistoryScreen.tsx`, `index.ts`; route `/history` in `apps/web/src/App.tsx`; History built in `apps/web/src/shell/destinations.ts` (update `destinations.test.ts`); styles in `apps/web/src/styles/base.css`

## Phase 4: User Story 2 - Filter and search the record (P1)

**Goal**: Filters and transcript search, kept in the URL.

**Independent test**: each filter alone and combined; search with snippet; reload keeps the view.

- [X] T019 [P] [US2] Test (server): `findSnippet` (earliest match, ≤ 200 characters, word boundaries, ellipses, every term marked, line breaks as spaces, accents), in `apps/server/src/history/snippet.test.ts` (data-model.md SearchMatch.text, SearchMatch.marks)
- [X] T020 [P] [US2] Test (server): `matchesQuery` for type, subcategory (any asked question), persona, grading (graded, not-graded, a signal; invalid report matches neither), from/to inclusive local days, unknown values match nothing, every search word required, in `apps/server/src/history/filter.test.ts` (data-model.md HistoryQuery.*)
- [X] T021 [P] [US2] Test (server): `GET /api/history?type=…&q=…` filters, returns `match` snippets only with a search, keeps options and total from the whole record, in `apps/server/src/routes/history.test.ts`
- [X] T022 [P] [US2] Test (web): `queryFromParams` / `paramsFromQuery` round trip and drop empty values, in `apps/web/src/history/query.test.ts`
- [X] T023 [P] [US2] Test (web): filters write the URL (replace), subcategory options follow the type, search applies on submit, snippet marks render, "No session matches" with Clear filters, reload from a URL restores the controls, in `apps/web/src/history/HistoryScreen.test.tsx`
- [X] T024 [US2] Implement `apps/server/src/history/snippet.ts` (data-model.md SearchMatch.text, SearchMatch.marks, HistoryEntry.match) and `apps/server/src/history/filter.ts` (data-model.md HistoryQuery.type, HistoryQuery.subcategory, HistoryQuery.persona, HistoryQuery.grading, HistoryQuery.from, HistoryQuery.to, HistoryQuery.q); apply them in `apps/server/src/history/service.ts` and parse the query in `apps/server/src/routes/history.ts`
- [X] T025 [US2] Implement `apps/web/src/history/query.ts` and `apps/web/src/history/HistoryFilters.tsx`; wire URL state into `HistoryScreen.tsx`; snippet rendering in `SessionList.tsx`

## Phase 5: User Story 3 - Open a session (P1)

**Goal**: The session page with facts, transcript with scores, scratchpad and report link or Grade.

**Independent test**: graded session → transcript, scratchpad, "See feedback report"; ungraded → "Grade this session" opens feedback with `{ grade: true }`.

- [X] T026 [P] [US3] Test (web): session page shows facts, one section per question with entries in order and closing, scores when graded, "All attempts" links only for existing questions, scratchpad or "empty", report card states (ready, none, blocked, grading, invalid), not found, in `apps/web/src/history/SessionScreen.test.tsx`
- [X] T027 [US3] Implement `apps/web/src/history/TranscriptSections.tsx` and `apps/web/src/history/SessionScreen.tsx` (FeedbackView from `GET /sessions/:id/feedback`); route `/history/:id` in `apps/web/src/App.tsx`

## Phase 6: User Story 4 - Compare attempts at one question (P2)

**Goal**: The question page lists attempts with highlights and compares two side by side.

**Independent test**: two graded sessions asking one question → both attempts, highlights; select both → side by side.

- [X] T028 [P] [US4] Test (server): `attemptsOf` finds every occurrence (twice in one session = two attempts), entries for that number only, review from the report's question with that number when ready, newest first, in `apps/server/src/history/attempts.test.ts` (data-model.md Attempt.number, Attempt.entries, Attempt.review, Attempt.report)
- [X] T029 [P] [US4] Test (server): `GET /api/questions/:id/attempts` returns attempts and an empty list for an unknown id, in `apps/server/src/routes/history.test.ts`
- [X] T030 [P] [US4] Test (web): attempts card lists attempts with signal, score, report link and highlights; "Not practiced yet" with practice link; compare offered only with ≥ 2; two checked → comparison (older first) with entries, score, strengths, gaps; third checkbox disabled, in `apps/web/src/history/AttemptsCard.test.tsx`
- [X] T031 [US4] Implement `apps/server/src/history/attempts.ts` (data-model.md Attempt.sessionId, Attempt.number, Attempt.title, Attempt.startedAt, Attempt.status, Attempt.type, Attempt.level, Attempt.persona, Attempt.report, Attempt.entries, Attempt.review), `attempts(questionId)` in `service.ts`, the route in `routes/history.ts`
- [X] T032 [US4] Implement `apps/web/src/history/AttemptsCard.tsx` and `CompareAttempts.tsx`; replace the "Your attempts" placeholder in `apps/web/src/questionBank/QuestionDetailScreen.tsx` (update its test)

## Phase 7: User Story 6 - The record follows the files (P2)

**Goal**: Hand edits, added and removed folders show on the next load; invalid files reported.

**Independent test**: edit a report signal, add a folder, break a front matter; reload History.

- [X] T033 [P] [US6] Test (server): through the app, a hand edit of `feedback.md`, a copied-in folder and a session written by a running practice session show on the next `GET /api/history` without reload calls, in `apps/server/src/routes/history.test.ts`
- [X] T034 [US6] Make T033 pass in `apps/server/src/history/sessionIndex.ts` (stat keys include feedback.md; no cache shared across library switches: the cache is keyed by folder path)

## Phase 8: User Story 5 - Delete a session (P3)

**Goal**: Delete a session folder after inline confirmation.

**Independent test**: confirm → folder gone and list updated; cancel → nothing changes; running → refused.

- [X] T035 [P] [US5] Test (server): practice `release(id)` refuses an active session and forgets a finished one; feedback `release(id)` refuses while grading and drops the last failure, in `apps/server/src/practice/release.test.ts` and `apps/server/src/feedback/service.test.ts`
- [X] T036 [P] [US5] Test (server): `DELETE /api/sessions/:id` removes the folder (200 `{ deleted }`), 404 for a bad id, missing folder or no library, 409 `session_active` for a running session, 409 `session_busy` while grading, in `apps/server/src/routes/history.test.ts` (data-model.md SessionDeleted)
- [X] T037 [P] [US5] Test (web): Delete shows the inline confirmation, Cancel hides it, confirm calls DELETE and navigates to `/history` with the status; a refusal shows an alert, in `apps/web/src/history/SessionScreen.test.tsx`
- [X] T038 [US5] Implement (data-model.md SessionDeleted) `release` in `apps/server/src/practice/service.ts` and `apps/server/src/feedback/service.ts`, `remove(id)` in `apps/server/src/history/service.ts`, `DELETE /sessions/:id` in `routes/history.ts`
- [X] T039 [US5] Implement `apps/web/src/history/DeleteSession.tsx` and use it in `SessionScreen.tsx`

## Phase 9: Polish & cross-cutting

- [X] T040 Seed the fixture library: `e2eEnvironment(name, { seed })` copies `e2e/fixtures/library/` in `e2e/support/servers.ts`; use it in `playwright.config.ts` and `playwright.screenshots.config.ts`
- [X] T041 [P] E2E journey: History → filter (type, grading, dates) and search "canary" → session page (transcript, scratchpad, score) → "See feedback report" → report; then delete the open-ended fixture session with confirmation; axe check, in `e2e/history.spec.ts`
- [X] T042 [P] E2E journey: question page → two attempts with highlights → select both → side-by-side comparison, in `e2e/history.spec.ts`
- [X] T043 Add screenshot captures for a session page, a feedback report and a question with attempts (two selected) in `e2e/screenshots/capture.screenshot.ts`
- [X] T044 [P] Update `docs/architecture.md` (history module paragraph) and the plan's Complexity Tracking for any function past 30 lines
- [X] T045 Run `npm run test:all` (green, no skips, under 300 s) and `npm run screenshots -- M2` once to check the captures

## Dependencies

- Phase 1 → Phase 2 → US1 → (US2, US3, US4, US6 in any order) → US5 (uses the session page) → Polish.
- US3 needs `/history` rows to link from but is testable alone; US4 needs only the index.

## Parallel examples

- Phase 2: T003, T005, T006, T007 together.
- US1: T010, T011, T012, T013 together, then T014–T018.
- US4: T028, T029, T030 together.

## Implementation strategy

MVP = Phases 1-3 (History lists the record). Then search/filters, session page, attempts, hand
edits, delete, then the seeded E2E journeys and screenshots.

## Phase 10: Convergence

- [X] T046 Hide "All attempts" for asked questions no longer in the content also on ungraded sessions: `FeedbackView.missingQuestions` lists asked and reported question ids missing from the content (`apps/server/src/feedback/service.ts`, test in `apps/server/src/feedback/service.test.ts`, web test in `apps/web/src/history/SessionScreen.test.tsx`) per FR-017 (partial)
