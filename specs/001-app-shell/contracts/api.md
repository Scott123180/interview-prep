# API contract: App shell (001)

Base: `http://127.0.0.1:<PORT>/api` (PORT default 4317). JSON in and out. Schemas live in
`packages/shared/src/api.ts` and are used by both server (validate requests) and web (parse
responses).

## GET /api/health

200 → `{ "status": "ok", "version": "0.1.0" }`

## GET /api/settings/library

200 → `LibrarySetting` (see data-model.md). Never fails because of a bad config file; it reports
`configError` instead.

## PUT /api/settings/library

Body: `{ "path": string }`

- 200 → `LibrarySetting` after saving (folder now exists).
- 400 → `ApiError` for an invalid body (`invalid_request`, field `path`) or an invalid path
  (`required`, `not_absolute`, `not_a_directory`).
- 409 → `ApiError` `config_invalid` when the config file is not valid YAML (not overwritten).
- 422 → `ApiError` `not_writable` or `cannot_create`.
- 500 → `ApiError` `internal_error` for anything unexpected (for example the config folder is
  not writable).

## ApiError

```json
{ "error": { "code": "not_absolute", "message": "Use a full path that starts with / or ~/.", "field": "path" } }
```

`field` is optional. `message` is plain language and shown to the user as is.

## Host check

Every request whose host is not `localhost`, `127.0.0.1` or `[::1]` gets 403 `ApiError`
`forbidden_host` (DNS-rebinding guard).

## Unknown routes

`/api/*` that matches nothing → 404 `ApiError` `not_found`.
