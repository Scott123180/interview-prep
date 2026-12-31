# Tasks: History polish (030)

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/ in `specs/030-history-polish/`
**Tests**: required (constitution II, TDD): test tasks come first in each phase. E2E is headless Playwright with the fake provider.

## Phase 1: Setup

- [X] T001 Export the coach file parser from the coach module's public interface: `readConversationText`, `COACH_FOLDER` and the `ConversationRecord` type in `apps/server/src/coach/index.ts`

## Phase 2: Foundational (shared schemas)

- [X] T002 Write failing tests in `packages/shared/src/historyApi.test.ts`: `HistoryQuery.plan` keeps `counted` and `1`-`12` and drops other values (data-model.md HistoryQuery.plan); `HISTORY_QUERY_KEYS` includes `plan`; `COACH_CHATS_TYPE` is `coach-chats`; `HistoryEntry.planWeek` defaults to null and `HistoryEntry.planItems` to [] (data-model.md HistoryEntry.planWeek, HistoryEntry.planItems); `CoachChatEntrySchema` parses (data-model.md CoachChatEntry.messageCount ≥ 0, CoachChatEntry.planWeek, CoachChatEntry.match); `HistoryList.chats`, `HistoryList.chatTotal`, `HistoryList.plan` default to [], 0, null (data-model.md HistoryList.chats, HistoryList.chatTotal, HistoryList.plan)
- [X] T003 Implement them in `packages/shared/src/historyApi.ts` (exported through `packages/shared/src/index.ts`): data-model.md HistoryQuery.plan, HistoryEntry.planWeek, HistoryEntry.planItems, CoachChatEntry.messageCount, CoachChatEntry.planWeek, CoachChatEntry.match, HistoryList.chats, HistoryList.chatTotal, HistoryList.plan

## Phase 3: User Story 1 - Coach conversations in the record (P1)

**Goal**: History lists readable coach conversations with sessions; a coach row opens the conversation.
**Independent test**: two sessions and one conversation give three rows in date order; the coach row links to `/coach/<id>`.

- [X] T004 [P] [US1] Failing tests in `apps/server/src/history/chatIndex.test.ts`: lists `coach/*.md` (data-model.md Chat index entry); re-reads only a changed file (counted reads); drops a removed file; skips an unreadable file, a file with invalid front matter and a name the app cannot address; no library or no `coach/` folder gives []
- [X] T005 [P] [US1] Failing tests in `apps/server/src/history/chats.test.ts`: `toChatEntry` maps title, mode, `modeName`, `startedAt` = created, `messageCount`, `planChanges` = applied summaries only in file order (data-model.md CoachChatEntry.modeName, CoachChatEntry.startedAt, CoachChatEntry.planChanges); search text is the title then each message
- [X] T006 [US1] Implement `apps/server/src/history/chatIndex.ts` (data-model.md Chat index entry, cached per file version so a search over hundreds of chats re-reads only changed files: SC-002) and `apps/server/src/history/chats.ts` (data-model.md CoachChatEntry.modeName, CoachChatEntry.startedAt, CoachChatEntry.messageCount, CoachChatEntry.planChanges)
- [X] T007 [US1] Failing tests in `apps/server/src/routes/history.test.ts`: `GET /api/history` answers `chats` newest first and `chatTotal`; a broken coach file is left out and the list still loads; no library gives `chats: []`; `options.types` ends with "Coach chats" only when chats exist (data-model.md HistoryList.options.types); a `?role=` request still answers sessions only (FR-016)
- [X] T008 [US1] Implement the chat list in `apps/server/src/history/service.ts` and `apps/server/src/history/entries.ts` (`listOptions`); wire nothing new in `apps/server/src/app.ts` yet
- [X] T009 [P] [US1] Failing tests in `apps/web/src/history/records.test.ts` (merge newest first, ties by id) and `apps/web/src/history/HistoryScreen.test.tsx`: a coach row shows the date link to `/coach/<id>`, "Coach · Weekly check-in · <title> · 6 messages" ("1 message" singular), the "Plan changed" tag and the applied summaries with a "See plan" link to `/plan`; no tag without applied proposals; conversations but no sessions lists the conversations instead of "No sessions yet."
- [X] T010 [US1] Implement `apps/web/src/history/records.ts`, the coach row in `apps/web/src/history/SessionList.tsx`, `apps/web/src/history/HistoryScreen.tsx` and styles in `apps/web/src/styles/base.css` (`.history-chat`, `.history-plan-changes`); update `apps/web/src/history/fixtures.ts`

## Phase 4: User Story 2 - Search and filter across sessions and chats (P1)

**Goal**: search finds conversations; Type "Coach chats" shows only conversations; session-only filters hide them.
**Independent test**: a word only in a coach message finds that conversation with a marked snippet; Type "Behavioral" shows no conversation.

- [X] T011 [P] [US2] Failing tests in `apps/server/src/history/filter.test.ts`: `matchesChat` keeps a chat for dates by local start day and for every search term; `chatsExcluded` for type (not coach-chats), subcategory, persona, role, grading and `plan=counted`; `sessionsExcluded` for `type=coach-chats`; with `type=coach-chats` session-only filters are ignored for chats (data-model.md Filter rules)
- [X] T012 [US2] Implement (data-model.md Filter rules, CoachChatEntry.match) `matchesChat`, `chatsExcluded`, `sessionsExcluded` in `apps/server/src/history/filter.ts` and use them with `findSnippet` for chats in `apps/server/src/history/service.ts`
- [X] T013 [US2] Failing route tests in `apps/server/src/routes/history.test.ts`: `?q=` finds a conversation by a message word ignoring case and accents with marks; several words must all match; `?type=coach-chats` answers no sessions; `?type=behavioral` answers no chats
- [X] T014 [P] [US2] Failing tests in `apps/web/src/history/HistoryScreen.test.tsx`: choosing Type "Coach chats" writes `type=coach-chats`, clears and hides Subcategory, Persona, Role and Grading; a coach snippet shows its marks
- [X] T015 [US2] Implement the filter behavior in `apps/web/src/history/HistoryFilters.tsx`

## Phase 5: User Story 3 - Plan weeks and plan tags (P2)

**Goal**: week headings show plan weeks inside the plan; sessions that counted for a plan item carry "Plan ✓"; a Plan filter.
**Independent test**: with a plan started last Monday, headings read "This week · plan week 2" and "Last week · plan week 1"; a session that completed a drill shows "Plan ✓".

- [X] T016 [P] [US3] Failing tests in `apps/server/src/history/planContext.test.ts`: span from `start` and the number of weeks (data-model.md HistoryList.plan); `weekOf(day)` is 1 on the start day, N inside, null before the start and after the last week, and follows a non-Monday start; `itemsOf(session)` lists items with `doneBy: 'session'` for that session only (hand marks name no session) (data-model.md HistoryEntry.planItems); no plan gives null span, null weeks, no items
- [X] T017 [US3] Implement `apps/server/src/history/planContext.ts`
- [X] T018 [US3] Failing tests in `apps/server/src/history/filter.test.ts` and `apps/server/src/routes/history.test.ts` (history service built with a `plan` function): sessions carry `planWeek` and `planItems`, chats carry `planWeek`; `plan` in the answer; `plan=counted` keeps sessions with items and no chats; `plan=2` keeps records of week 2; a plan filter without a plan is ignored; a failing `plan()` answers `plan: null`
- [X] T019 [US3] Implement (data-model.md HistoryEntry.planWeek, HistoryEntry.planItems, CoachChatEntry.planWeek, HistoryList.plan, Filter rules) the plan option in `apps/server/src/history/service.ts`, `apps/server/src/history/entries.ts` (`toEntry`), `apps/server/src/history/chats.ts` and `apps/server/src/history/filter.ts`; wire `plan: () => late.plans?.view().then((v) => v.plan)` in `apps/server/src/app.ts`
- [X] T020 [P] [US3] Failing tests in `apps/web/src/history/weeks.test.ts`: a record with `planWeek` goes to its plan week's group labelled "<calendar heading> · plan week N" ("This week · plan week 1"); records without keep 008's calendar groups and labels
- [X] T021 [P] [US3] Failing tests in `apps/web/src/history/HistoryScreen.test.tsx`: a session with `planItems` shows "Plan ✓" with "Counted for the plan: <titles>" as its title and screen-reader text; the Plan select appears only with a plan, offers Any, Counted for the plan, Plan week 1..N and writes `plan=`
- [X] T022 [US3] Implement `apps/web/src/history/weeks.ts`, the "Plan ✓" tag in `apps/web/src/history/SessionList.tsx` and the Plan select in `apps/web/src/history/HistoryFilters.tsx`

## Phase 6: User Story 4 - The summary line (P3)

- [X] T023 [P] [US4] Failing tests in `apps/web/src/history/summary.test.ts`: "4 sessions · 2 coach chats"; "4 sessions" with no chats; "3 of 4 sessions · 1 of 2 coach chats" when filtered; the chat part left out when chats are excluded; only "1 of 2 coach chats" for Type "Coach chats"
- [X] T024 [US4] Implement `apps/web/src/history/summary.ts` and use it in `apps/web/src/history/HistoryScreen.tsx`

## Phase 7: Polish and cross-cutting

- [X] T025 E2E journey in `e2e/history.spec.ts`: write a coach conversation file with a unique word and an applied proposal into the run's library; search the word and see the conversation with the word marked and "Plan changed"; choose Type "Coach chats" (address `type=coach-chats`, no session rows); open the conversation on the Coach screen; axe check on the filtered list (FR-017)
- [X] T026 [P] Screenshot fixture `e2e/fixtures/plan-library/sessions/2026-12-24-behavioral-plan-drill/session.md` (finished, answers `behavioral-led-incident`, plan week 1) and entries `history-plan-weeks` and `history-coach-chats` in `e2e/screenshots/screens.ts`
- [X] T027 [P] Update `docs/architecture.md` (history module reads coach chats and the plan) and `specs/008-history/contracts/ui.md` cross-reference note
- [X] T028 Run `npm run test:all` (green, no skips, under 300 s)

## Dependencies

- T001 → T006; T002–T003 → all story phases.
- US1 (T004–T010) → US2 (filters use chat entries) → US3 (plan fields on entries) → US4 (counts use both kinds).
- T025 after T015; T026 after T022.

## Parallel examples

- US1: T004, T005 and T009 together (different files).
- US3: T016, T020 and T021 together.

## Implementation strategy

MVP = Phase 1–4 (coach chats listed, searchable, filterable). Then plan weeks and tags (US3), the summary (US4), E2E, screenshots and docs.

## Phase 8: Convergence

- [X] T029 Add a note to `specs/008-history/contracts/ui.md` that 030 extends the Sessions tab (coach rows, plan weeks, Plan filter; see `specs/030-history-polish/contracts/ui.md`) per T027 (partial)
