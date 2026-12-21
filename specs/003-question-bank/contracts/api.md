# API contract: Question bank (003)

Base `http://127.0.0.1:<PORT>/api`. Read routes from 002 are unchanged except the one noted.
Shapes in [../data-model.md](../data-model.md); zod schemas in
`packages/shared/src/questionBankApi.ts`. Errors use `ApiError` (001) plus optional `fields`.

## GET /api/questions (002, extended)

`collection` also accepts `smart:never-practiced`: every question not named by a session in the
library's `sessions/` folder. Everything else as in 002.

## POST /api/questions

Body `QuestionDraft`.

- 201 → `Question` (from the reloaded index), header `Location: /api/questions/<id>`.
- 400 `invalid_request` — body is not a `QuestionDraft` (wrong types).
- 422 `validation_failed` — `fields: FieldError[]`; nothing written.
- 409 `no_library` | `read_only` — no library folder, or it is the built-in content folder.
- 422 `not_writable` — the folder cannot be written (message names it).

## PUT /api/questions/:id

Body `QuestionDraft`. Rewrites the library file, or writes a library copy of a built-in question.

- 200 → `Question`.
- 404 `not_found`; other errors as POST.

## DELETE /api/questions/:id

- 200 → `{ id, restored: 'built-in' | null }` — `built-in` when a built-in question with the
  same id shows again.
- 404 `not_found`; 409 `read_only` when the question has no library file.

## GET /api/collections

200 → `{ collections: CollectionSummary[] }`.

## POST /api/collections

Body `{ name }`. 201 → `CollectionSummary`. 422 `validation_failed` (`fields: [{ field: 'name' }]`);
409/422 write errors as for questions.

## PATCH /api/collections/:id

Body `UpdateCollectionRequest`. 200 → `CollectionSummary`.
404 `not_found`; 409 `read_only` (not editable: smart, import, coach or saved filter);
422 `validation_failed` (empty name, empty body).

## DELETE /api/collections/:id

200 → `{ id }`. 404 `not_found`; 409 `read_only` (not deletable).
