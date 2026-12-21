# API contract: Question import (004)

Base `http://127.0.0.1:<PORT>/api`. Shapes in [../data-model.md](../data-model.md); zod schemas
in `packages/shared/src/importApi.ts`. Errors use `ApiError` (001/003). Both routes reject a
body over 6 MB with 413 `too_large` before reading it.

## POST /api/import/preview

Body `PreviewRequest`. Reads nothing from disk and writes nothing.

- 200 → `PreviewResponse` (rows in file order, then row/item order within a file).
- 400 `invalid_request` — not a `PreviewRequest` (types, empty list).
- 413 `too_large` — more than 200 files, more than 5 MB of text, or more than 1,000 questions
  found; the message names the limit.

## POST /api/import

Body `ConfirmRequest`. Writes the question files and the collection, reloads the index.

- 201 → `ImportResult`.
- 400 `invalid_request`; 413 `too_large` (more than 1,000 items).
- 422 `validation_failed` — `fields: [{ field: 'items.<i>.<field>', message }]`; nothing written.
- 409 `no_library` | `read_only`; 422 `not_writable`; 500 `write_failed` — nothing from the
  batch remains.

## GET /api/taxonomy (002, unchanged response)

The taxonomy file's new optional `keywords` lists are not part of the API response.
