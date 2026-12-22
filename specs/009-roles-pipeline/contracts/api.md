# API: Roles (009)

All JSON. Errors are the shared `ApiError` (`{ error: { code, message, field?, fields? } }`).
`:slug` must match `ENTITY_ID_PATTERN` and name an existing role folder, else 404 `not_found`.
Writes without a library folder: 409 `no_library`. Invalid bodies: 422 `validation_failed` with
`fields`.

| Method | Path | Body | Answer |
|--------|------|------|--------|
| GET | `/api/roles` | — | `RoleList` (archived included; the client filters) |
| POST | `/api/roles` | `RoleInput` | 201 `RoleDetail` |
| GET | `/api/roles/:slug` | — | `RoleDetail` |
| PUT | `/api/roles/:slug` | `RoleInput` | `RoleDetail` (`edited` event listing changed fields; none when nothing changed) |
| PUT | `/api/roles/:slug/stage` | `{ stage }` | `RoleDetail` (`stage` event; no write when unchanged) |
| POST | `/api/roles/:slug/notes` | `{ text }` (1–2,000 after trim) | `RoleDetail` |
| PUT | `/api/roles/:slug/archived` | `{ archived: boolean }` | `RoleDetail` (`archived` / `restored` event) |
| POST | `/api/roles/:slug/level/suggest` | — | `RoleDetail` (`level-suggested` event) or 502 `ai_failed` with the failure's plain message |
| PUT | `/api/roles/:slug/level` | `{ level: <level id of the track> }` | `RoleDetail` (`level-confirmed` event); 422 when the id is not on the track |

`RoleInput`: `company`, `title`, `track`, `levelName?`, `stage?`, `applied?`, `next?`,
`rounds?`, `contacts?`, `links?`, `jobDescription?`, `notes?`, `lesson?` (data-model.md limits).
Empty strings mean absent. `level`, `suggestion`, `archived`, `created` and `updated` are never
taken from the body.
