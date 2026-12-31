# API: History polish (030)

## GET /api/history (extended from 008)

Query: 008's `HistoryQuery` plus `plan` (`counted` | `1`-`12`); `type=coach-chats` selects coach chats.

200 `HistoryList` (data-model.md): `sessions` (each with `planWeek`, `planItems`), `total`, `chats`, `chatTotal`, `plan`, `options` (types may end with "Coach chats"), `issues` (session files only, as 008), `library`.

- No library: `chats: []`, `chatTotal: 0`, `plan: null` beside 008's empty answer.
- A plan view that fails or has no plan: `plan: null`, every `planWeek` null, every `planItems` empty.
- Coach files that cannot be read are left out (not in `issues`).
- Every call reflects the files at that moment (added, edited, removed conversations).

`GET /questions/:id/attempts` and `DELETE /sessions/:id` are unchanged.
