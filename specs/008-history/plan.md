# Implementation Plan: History

**Branch**: `008-history` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Turn the saved session folders into a record the person can browse. A new server module
`history/` keeps an in-memory index of `sessions/<id>/session.md` and `feedback.md`, refreshed on
every read by checking each file's modification time and size (so hand edits, copied folders and
sessions written during this run show at once, with no watcher delay), and answers three routes:
the filtered, searched list (`GET /api/history`), the attempts at one question
(`GET /api/questions/:id/attempts`) and delete (`DELETE /api/sessions/:id`). The web app gets a
`history/` module: the History screen (Sessions tab grouped by calendar week, filters and search
kept in the URL, Trends placeholder), the session page (`/history/:id`: facts, transcript with
per-question scores, scratchpad, report link or "Grade this session", delete with inline
confirmation) and the attempts card that replaces 003's placeholder on question detail, with a
side-by-side comparison of two attempts. Fixture sessions with reports seed both Playwright
libraries so the E2E journeys and `npm run screenshots -- M2` show real data with no AI call.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM

**Primary Dependencies**: existing only: Hono, zod 4, yaml 2, React 19, react-router
(`useSearchParams`). No new packages.

**Storage**: reads library `sessions/<id>/{session.md,scratchpad.md,feedback.md}`; delete removes
the folder. The index is an in-memory cache keyed by file stats, rebuildable from the files.

**Testing**: Vitest. Shared: query and response schemas. Server: text folding and snippets
(pure), query filtering (pure), week-independent list building, attempts (pure), the index against
temp folders (add, edit, remove, invalid file, unchanged files not re-read), the service (status
of running sessions, delete refusals), routes in-process. Web: URL ↔ query (pure), week grouping
and labels (pure), History screen states with stubbed fetch, session page states, delete
confirmation, attempts card and comparison. A seed test checks the fixture library validates.
E2E (headless, fake provider, seeded fixture sessions): `e2e/history.spec.ts` with two journeys.

**Target Platform**: local machine, server on 127.0.0.1

**Project Type**: web application (npm workspaces)

**Performance Goals**: list and search of 500 sessions in under 1 s (SC-002): one `readdir` plus
two `stat`s per folder per request; only changed files are re-read; search scans pre-folded text.

**Constraints**: no AI call; no new database; functions ≤ 30 lines except Complexity Tracking;
360 px; suite well under 300 s

**Scale/Scope**: 3 API routes, 2 screens (one replacing a placeholder), 1 card, 1 fixture library

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-103–D-108), plan decisions (D-109–D-113) logged | Pass |
| II. TDD, targeted, fast | tests first per task; temp folders, no sleeps; detail in unit tests, two E2E journeys | Pass |
| III. Headless E2E | `e2e/history.spec.ts` against the fake provider and a seeded temp library | Pass |
| IV. Files are truth | the record is read from the session files on every request; nothing else stored; invalid files reported with file and field | Pass |
| V. AI behind interfaces | no AI call in this feature; grading stays 007's | Pass |
| VI. Suggestions | report signals shown as 007 saved them (already labeled AI-inferred on the report) | Pass |
| VII. Simple, accessible UI | one primary action per state; labeled filters; week headings; `role="status"` messages; 360 px stacking | Pass |
| VIII. Small, modular, typed | new `history/` modules (server, web) with `index.ts`; practice and feedback each gain one small public method; feedback exports its file reader | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/008-history/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md  contracts/ui.md  contracts/files.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── historyApi.ts         HistoryQuery, HistoryEntry, HistoryList, Attempt, AttemptList,
│                         SessionDeleted, GRADING_FILTERS
└── index.ts              re-export
apps/server/src/
├── practice/service.ts   + isRunning(id), release(id)
├── feedback/service.ts   + release(id)
├── feedback/index.ts     + readFeedbackText, FEEDBACK_FILE exports
├── history/
│   ├── index.ts          public: createHistoryService, HistoryService
│   ├── fold.ts           foldText (same length, lowercase, no accents), searchTerms (pure)
│   ├── snippet.ts        findSnippet(text, folded, terms) → SearchMatch | null (pure)
│   ├── sessionIndex.ts   createSessionIndex(content): load() → IndexedSession[] (stat-checked cache)
│   ├── entries.ts        toEntry(indexed, labels, running) → HistoryEntry; listOptions (pure)
│   ├── filter.ts         matchesQuery(entry, query, subcategoriesOf) (pure)
│   ├── attempts.ts       attemptsOf(questionId, indexed, labels) (pure)
│   └── service.ts        list(query), attempts(questionId), remove(id)
├── routes/history.ts     GET /history, GET /questions/:id/attempts, DELETE /sessions/:id
└── app.ts                wires the history service (shares practice and feedback services)
apps/web/src/
├── history/
│   ├── index.ts          HistoryScreen, SessionScreen, AttemptsCard
│   ├── api.ts            getHistory, getSession (feedback view), deleteSession, getAttempts
│   ├── query.ts          queryFromParams / paramsFromQuery (pure)
│   ├── weeks.ts          groupByWeek, weekLabel (pure)
│   ├── format.ts         dayLabel, durationLabel, signalLabel, statusLabel (pure)
│   ├── HistoryScreen.tsx  HistoryFilters.tsx  SessionList.tsx
│   ├── SessionScreen.tsx  TranscriptSections.tsx  DeleteSession.tsx
│   ├── AttemptsCard.tsx   CompareAttempts.tsx
│   └── fixtures.ts       test-only
├── feedback/index.ts     + SessionFacts, screenTitle exports (reused by the session page)
├── questionBank/QuestionDetailScreen.tsx   "Your attempts" placeholder → AttemptsCard
├── shell/destinations.ts History built (milestone null)
├── App.tsx               /history → HistoryScreen, /history/:id → SessionScreen
└── styles/base.css       week groups, rows, snippet marks, compare columns
e2e/fixtures/library/sessions/<4 fixture sessions>/   session.md, scratchpad.md, feedback.md
e2e/support/servers.ts    e2eEnvironment(name, { seed }) copies the fixture library
playwright.config.ts  playwright.screenshots.config.ts   seed the fixture library
e2e/history.spec.ts       two journeys
e2e/screenshots/capture.screenshot.ts   + session page, feedback report, question with attempts
```

**Structure Decision**: one server module `history/` and one web module `history/`, each with an
`index.ts`. The server module reads files itself through the public parsers of `practice/`
(`readSessionText`) and `feedback/` (`readFeedbackText`), and asks the practice and feedback
services whether a session is running or being graded. The web module reuses `feedback/`'s
`SessionFacts` and calls 007's `GET /sessions/:id/feedback` for the session page, which already
holds the transcript, scratchpad, report and gradability.

## Key design points

- **Index** (`sessionIndex.ts`, research R1): `load()` lists `sessions/` (hidden and non-id names
  skipped), stats `session.md` and `feedback.md` per folder in parallel, and reuses the cached
  parse when both stat keys (`mtimeMs:size`, or `-` when missing) are unchanged; otherwise it reads
  and parses again. Folders without `session.md` are skipped (a session being created). Removed
  folders drop out of the cache. Each indexed session holds the parsed record (or the issue), the
  report read (`ok`/issue/none) and its search text (titles + transcript, one entry per line) with
  the folded copy.
- **Labels are computed per request** from the current content snapshot (type, level, persona
  names; question subcategories), so content edits show too.
- **Status**: a file status `active` is `active` when the practice service is running that id,
  else `interrupted`; the others as saved.
- **Search** (research R2): fold = per character NFD, strip combining marks, lowercase, keep one
  character per input character so indexes line up with the original text. Terms = folded query
  split on non-letters/digits. A session matches when every term occurs in its folded text. The
  snippet is a window of up to 200 characters around the earliest match, widened to word
  boundaries, with "…" when cut, line breaks shown as spaces, and every term occurrence in the
  window marked.
- **Filters** (`filter.ts`): AND of type, subcategory (any asked question's subcategory in the
  current content), persona, grading (`graded` = report ready, `not-graded` = no report,
  `<signal>` = report ready with that signal; an unreadable report matches neither), from/to
  (local `YYYY-MM-DD` of the start, inclusive). Unknown values match nothing; malformed dates and
  grading values are ignored by the query schema.
- **Options** come from the whole record (not the filtered list): types, personas and
  subcategories present, in taxonomy order (personas by name).
- **Attempts** (`attempts.ts`): each position `i` of `questions` equal to the id is attempt number
  `i + 1`; its transcript entries are those with `question === i + 1`; its review is the report
  question with that number (when the report is ready). Newest first.
- **Delete** (`service.ts`): 404 for a bad id or a folder without `session.md`; feedback
  `release(id)` refuses while grading (409 `session_busy`) and forgets the last failure; practice
  `release(id)` refuses an active session (409 `session_active`) and forgets a finished live
  session; then `rm -r` the folder.
- **Web URL state**: `useSearchParams`; every filter change replaces the URL (`replace: true`);
  search applies on submit, so typing adds no entries (FR-011). The list request key is the query
  string.
- **Week grouping** (`weeks.ts`): Monday 00:00 local of each start; "This week" / "Last week" /
  "Week of Nov 30" (", 2025" when not the current year), given `now`.
- **Session page**: `GET /sessions/:id/feedback` (007 `FeedbackView`): `SessionFacts` header,
  report summary (signal + "See feedback report") or "Grade this session" (link to
  `/feedback/:id` with state `{ grade: true }`, D-098) or the blocked reason; transcript sections
  with per-question score badges and "All attempts" links; scratchpad; delete with inline confirm,
  then `navigate('/history', { state: { status } })`.
- **Attempts card**: full-width card after the card grid; checkboxes "Compare" (at most two; the
  rest disabled once two are checked); with two checked, a comparison region with two columns
  (older first), stacked under 640 px.
- **Fixtures** (contracts/files.md): four sessions in `e2e/fixtures/library/`, avoiding the
  conflict and failure questions the practice journeys use and the question the collections
  journey expects never practiced.

## Plan decisions (logged in docs/decisions.md)

- D-109: the session index is checked against file stats on every read instead of a watcher, so
  hand edits and sessions written during this run show on the next request without a debounce
  window; only changed files are re-read.
- D-110: search folds case and accents character by character, requires every word, and returns
  one snippet of at most 200 characters around the earliest match with all matches marked.
- D-111: the session page reads 007's `GET /sessions/:id/feedback` view; new routes are only
  `GET /history`, `GET /questions/:id/attempts` and `DELETE /sessions/:id`.
- D-112: practice and feedback services gain `release(id)` (refuse while running / grading,
  forget in-memory state); practice gains `isRunning(id)`; feedback exports `readFeedbackText`.
- D-113: E2E and screenshot libraries are seeded from `e2e/fixtures/library/` when the run's temp
  folder is created; the attempts card sits full width below the card grid.

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| `createHistoryService` and `createSessionIndex` closures past 30 lines | Each holds shared state (the cache; the index plus practice/feedback handles) used by several inner functions that stay ≤ 30 lines | Free functions would thread the cache and handles through every call |
