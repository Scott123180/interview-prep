# API: Practice for a role (011)

All JSON, errors are the shared `ApiError`.

## Changed

| Method | Path | Change |
|--------|------|--------|
| POST | `/api/sessions` | body `PracticeSetup` may hold `role: { slug, round? }`. 422 `validation_failed` field `role` when the role does not exist, is archived or closed ("<Company> is closed. Pick another role or General."), or the round is not one of its rounds |
| GET | `/api/sessions/:id` | `setup.role` restored from the file; `labels.role` = company |
| GET | `/api/roles/:slug` | `RoleDetail` + `themes`, `themesIssue`, `themesStale`, `extraction` |
| GET | `/api/history` | query `role`; entries `role`, `round`; `options.roles` |

## New

| Method | Path | Body | Answer |
|--------|------|------|--------|
| POST | `/api/roles/:slug/themes/extract` | — | `RoleDetail` with suggested themes; 422 field `jobDescription` when the role has none; 502 `ai_failed` with the plain message (nothing written); 409 `no_library` |
| PUT | `/api/roles/:slug/themes` | `ThemesInput` | `RoleDetail` with confirmed themes; 422 `validation_failed` with `fields` |
