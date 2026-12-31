# Implementation Plan: History polish (coach chats, plan weeks, plan tags)

**Branch**: `030-history-polish` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

`GET /api/history` gains coach conversations, the plan's span and plan facts per session; the History Sessions tab merges sessions and coach chats into one list grouped by week, heads weeks inside the plan with "· plan week N", tags sessions that counted for a plan item, and adds "Coach chats" to the Type filter and a Plan filter.

- **Server (`history/`)**: a second stat-checked index (`chatIndex.ts`) reads `<library>/coach/*.md` with the coach module's public parser (`readConversationText`, now exported from `coach/index.ts`), keeping each conversation's searchable text folded once per file version. The plan comes in through an injected `plan()` function (wired late in `app.ts` to `plans.view()`, as Trends already reads it), from which `planContext.ts` derives the span (start, weeks), each local day's plan week and the items each session marked done. `filter.ts` gains the chat filter and the Plan filter; `service.ts` answers `chats`, `chatTotal` and `plan` beside the unchanged `sessions`.
- **Shared**: `HistoryQuery.plan`, `COACH_CHATS_TYPE`, `HistoryEntry.planWeek` / `planItems`, `CoachChatEntrySchema`, `HistoryList.chats` / `chatTotal` / `plan` (defaults keep older shapes valid).
- **Web (`history/`)**: `records.ts` merges and sorts the two lists; `weeks.ts` groups by plan week when an entry has one; `SessionList.tsx` renders session rows (with "Plan ✓") and coach rows; `HistoryFilters.tsx` gains the Plan select and hides session-only selects for "Coach chats"; `summary.ts` writes the count line.

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19, Node 22

**Primary Dependencies**: existing only (Hono, zod, React Router)

**Storage**: reads existing files only (`coach/*.md`, `plans/main/plan.yaml` through the plan service, `sessions/`); no new file or format

**Testing**: Vitest (shared schemas; history server units and the route in-process; web components with Testing Library); one headless Playwright journey added to `e2e/history.spec.ts`; gate screenshot entries for History with plan weeks and coach chats

**Target Platform**: local web app

**Project Type**: web application (`apps/web`, `apps/server`, `packages/shared`)

**Performance Goals**: a search over 300 sessions and 300 conversations under 1 s (SC-002): unchanged files are not re-read or re-folded; one plan view per request

**Constraints**: the Roles screen's `?role=` request keeps returning sessions only (FR-016); no writes; 360 px; keyboard and screen reader

**Scale/Scope**: history server module, shared history API schema, History web screen; one export added to the coach module; app wiring

## Constitution Check

| Principle | Status |
|-----------|--------|
| I. Spec-first | Spec, clarifications (D-484 to D-488) and this plan precede code |
| II. TDD | Tests first per task; `npm run test:changed`; full suite before done |
| III. Headless E2E | One journey (coach chat listed, searched, filtered, opened); screenshots headless |
| IV. Files are truth | Reads `coach/*.md` and the plan files; the in-memory index is rebuilt from them (stat-checked) |
| V. AI behind interfaces | No AI involved |
| VI. Suggestions | Applied coach plan changes are shown with their summaries and a link to the plan's change log |
| VII. Accessible UI | Labelled selects, link text, tags with screen-reader text, 360 px |
| VIII. Modular code | History imports only `coach/index.ts` (public parser); the plan arrives as an injected function, so history never imports plan internals and no runtime import cycle appears |
| IX. Review | analyze, converge, code review |

Result: PASS. Re-check after design: PASS.

## Design

### Shared (`packages/shared/src/historyApi.ts`)

- `COACH_CHATS_TYPE = 'coach-chats'`; `HistoryQuery.plan` lenient `counted` or `1`-`12`; `HISTORY_QUERY_KEYS` adds `plan`.
- `HistoryEntry.planWeek` (number or null, default null), `HistoryEntry.planItems` (`{ id, title }[]`, default []).
- `CoachChatEntrySchema` and `HistoryList.chats` (default []), `chatTotal` (default 0), `plan` (`{ start, weeks }` or null, default null). See data-model.md.

### Server

- `coach/index.ts`: export `readConversationText` and `COACH_FOLDER` (public parser of the file format 015 owns).
- `history/chatIndex.ts` (new): `createChatIndex({ libraryDir, readText? })` → `load()`: lists `coach/*.md`, stat-checks each, re-reads and re-folds only changed files, drops removed ones, skips unreadable files and names the app cannot address.
- `history/planContext.ts` (new): `planContextOf(body | null)` → `{ span: { start, weeks } | null, weekOf(day) → number | null, itemsOf(sessionId) → { id, title }[] }`; `NO_PLAN`.
- `history/chats.ts` (new): `toChatEntry(chat, plan)`, chat search text.
- `history/filter.ts`: `matchesQuery` adds the Plan filter for sessions; new `matchesChat(row, query, terms)`; `chatsExcluded(query)` / `sessionsExcluded(query)`.
- `history/entries.ts`: `toEntry` takes the plan context (`planWeek`, `planItems`); `listOptions` appends "Coach chats" to the types when chats exist.
- `history/service.ts`: options add `plan?: () => Promise<PlanBody | null>`; new `record(query)` (the route's answer) loads sessions, chats and the plan in parallel (a failing plan read means no plan) and answers the new fields; `list(query)` stays sessions only (no chats, no plan read) for Today and the coach's sources.
- `app.ts`: `createHistoryService({ …, plan: () => late.plans?.view().then((v) => v.plan) ?? null })` with `late.plans` set after the plan service is built.

### Web

- `history/records.ts` (new): `HistoryRecord` = session or chat; `recordsOf(list)` merged newest first.
- `history/weeks.ts`: `groupByWeek(records, now, plan)`: a record with a plan week goes to that plan week's group (start = plan start + 7 × (N − 1)), labelled `weekLabel(start, now) + " · plan week N"`; others to their calendar week.
- `history/SessionList.tsx`: session row adds the "Plan ✓" tag (title and visually hidden text "Counted for the plan: …"); `ChatRow`: date link to `/coach/<id>`, facts "Coach · <mode> · <title> · N messages", "Plan changed" tag, applied summaries line with "See plan" link, snippet.
- `history/HistoryFilters.tsx`: Plan select (only with `list.plan`): Any, Counted for the plan, Plan week 1..N; choosing "Coach chats" clears and hides Subcategory, Persona, Role and Grading.
- `history/summary.ts` (new): `summaryText(list, query)`.
- `history/HistoryScreen.tsx`: uses records, the summary and the empty states with chats.
- `styles/base.css`: `.history-plan-changes`, tag variant.

### E2E and screenshots

- `e2e/history.spec.ts`: a journey that writes a coach conversation file (applied proposal, unique word) into the run's library, finds it by search with a marked snippet, sees "Plan changed", filters Type "Coach chats", and opens it on the Coach screen.
- `e2e/fixtures/plan-library/sessions/2026-12-24-behavioral-plan-drill/` (new, screenshots only): a finished session on `behavioral-led-incident` in plan week 1, so item i4 is done by a session and the row shows "Plan ✓".
- `e2e/screenshots/screens.ts`: `history-plan-weeks` (`/history`, plan-week headings, coach row, Plan ✓) and `history-coach-chats` (`/history?type=coach-chats`).

## Complexity Tracking

| Item | Why | Simpler alternative rejected |
|------|-----|------------------------------|
| History reads the plan through an injected function wired late in `app.ts` | The plan service already depends on history (`facts`); a direct dependency would make a construction cycle | Re-deriving plan progress inside history would duplicate 012's matching rules |
