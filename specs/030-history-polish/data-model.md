# Data model: History polish

No file format changes. Shapes below are API objects in `packages/shared/src/historyApi.ts`.

## HistoryQuery (extended)

| Field | Rule |
|-------|------|
| `type` | as 008; the reserved value `coach-chats` (`COACH_CHATS_TYPE`) lists coach chats only |
| `plan` | optional; `counted` or `1`-`12`; anything else is dropped (lenient, like `grading`) |

`HISTORY_QUERY_KEYS` gains `plan` (kept in the address).

## HistoryEntry (extended, sessions)

| Field | Type | Rule |
|-------|------|------|
| `planWeek` | int ≥ 1 or null (default null) | the plan week holding the session's local start day; null without a readable plan or outside its weeks |
| `planItems` | `{ id, title }[]` (default []) | plan items the plan view marks done by this session (`doneBy: 'session'`, `session` = id) |

## CoachChatEntry (new)

| Field | Type | Rule |
|-------|------|------|
| `id` | string | the file name without `.md`; opens `/coach/<id>` |
| `title` | string | front matter `title` |
| `mode` | coach mode | front matter `mode` |
| `modeName` | string | `COACH_MODE_LABELS[mode]` |
| `startedAt` | ISO string | front matter `created` |
| `messageCount` | int ≥ 0 | messages in the body |
| `planChanges` | string[] | summaries of proposals with `state: applied`, in file order |
| `planWeek` | int ≥ 1 or null | as for sessions, from `created` |
| `match` | SearchMatch or null | the snippet when searching |

Search text: the title, then each message's text, one per line (folded like sessions, 008 R2).

## HistoryList (extended)

| Field | Type | Rule |
|-------|------|------|
| `chats` | CoachChatEntry[] (default []) | filtered, newest first by `startedAt` then id |
| `chatTotal` | int ≥ 0 (default 0) | readable conversations in the library |
| `plan` | `{ start: 'YYYY-MM-DD', weeks: int }` or null (default null) | the current readable plan's span |
| `options.types` | as 008, plus `{ id: 'coach-chats', name: 'Coach chats' }` last when `chatTotal > 0` | |

## Filter rules

- Sessions are excluded entirely when `type = coach-chats`.
- Chats are excluded entirely when any of `type` (other than `coach-chats`), `subcategory`, `persona`, `role`, `grading` is set, or `plan = counted`.
- With `type = coach-chats`, chats are filtered by `from`, `to`, plan week and search only.
- `plan = counted` keeps sessions with `planItems` non-empty; `plan = N` keeps records with `planWeek = N`. Without a plan, `plan` is ignored.
- `from`/`to`/search apply to both kinds by local start day / search text.

## Chat index entry (server, in memory)

`{ id, file, front, messages, text, folded }`, cached per file by `mtimeMs:ctimeMs:size`; files whose name or content cannot be read are skipped.
