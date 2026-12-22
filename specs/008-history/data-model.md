# Data model: History (008)

Zod schemas in `packages/shared/src/historyApi.ts`. No new file formats: sessions are 006's
`session.md` (+ `scratchpad.md`), reports are 007's `feedback.md`.

## HistoryQuery (GET /api/history query string; also the History page URL)

| Field | Type | Rules |
|-------|------|-------|
| type | entity id | optional; a taxonomy category |
| subcategory | entity id | optional |
| persona | entity id | optional |
| grading | `graded \| not-graded \| <HiringSignal>` | optional; another value is ignored |
| from, to | `YYYY-MM-DD` | optional, inclusive local days; malformed values ignored |
| q | text | optional, ≤ 200 characters; trimmed; no letters/digits = no search |

## HistoryEntry

| Field | Type | Notes |
|-------|------|-------|
| id | string | folder name |
| startedAt | ISO | |
| endedAt | ISO or null | |
| status | SessionStatus | file `active` → `active` if running in this app, else `interrupted` |
| type, level, persona | `{ id, name }` | names from the current content, the id when gone |
| questionCount | int ≥ 0 | asked questions |
| durationMs | int or null | ended − started − paused; null without an end |
| report | `{ state: none \| ready \| invalid, signal: HiringSignal \| null }` | signal when ready |
| match | SearchMatch or null | only when the query has search terms |

**SearchMatch**: `{ text: string (≤ ~202 chars incl. ellipses), marks: { start, end }[] }` with
offsets into `text`, sorted, non-overlapping.

## HistoryList (GET /api/history)

| Field | Type | Notes |
|-------|------|-------|
| sessions | HistoryEntry[] | matching, newest first by startedAt (id descending on ties) |
| total | int | all valid sessions before filtering |
| options | `{ types: {id,name}[], subcategories: {id,name,type}[], personas: {id,name}[] }` | values present in the record |
| issues | `{ file, field, message }[]` | session files that do not validate |
| library | boolean | false when no library folder is chosen |

## Attempt (GET /api/questions/:id/attempts)

| Field | Type | Notes |
|-------|------|-------|
| sessionId | string | |
| number | int ≥ 1 | position of the question in the session |
| title | string | the title recorded in the transcript |
| startedAt | ISO | |
| status | SessionStatus | as in HistoryEntry |
| type, level, persona | `{ id, name }` | |
| report | `{ state, signal }` | as in HistoryEntry |
| entries | TranscriptEntry[] | the question's entries (question, follow-ups, answers) |
| review | `{ score, comment, strengths[], gaps[], highlights[] }` or null | the report's question with this number, when ready |

**AttemptList**: `{ attempts: Attempt[] }`, newest first, then by number.

## SessionDeleted (DELETE /api/sessions/:id)

`{ deleted: string }` — the id.

## IndexedSession (server only)

`{ id, folder, sessionKey, feedbackKey, read: { ok: true, record: SessionRecord } | { ok: false,
issue }, report: FeedbackRead | undefined, text, folded }` — `text` is the titles then each
transcript entry, one per line.

## WeekGroup (web only)

`{ start: Date (Monday 00:00 local), label: string, sessions: HistoryEntry[] }`.
