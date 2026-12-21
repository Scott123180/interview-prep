# Data model: Question import (004)

Builds on 002 (Question, Collection, Taxonomy) and 003 (QuestionDraft, FieldError,
CollectionSummary). New zod schemas live in `packages/shared/src/importApi.ts`.

## Limits (`IMPORT_LIMITS`)

| Name | Value |
|------|-------|
| maxFileBytes | 1,000,000 |
| maxBatchBytes | 5,000,000 |
| maxFiles | 200 |
| maxQuestions | 1,000 |
| maxSourceLabel | 80 characters |

## ImportFile (request item)

| Field | Type | Rules |
|-------|------|-------|
| path | string | 1–500 chars; relative path in the chosen folder, or the file name; a label only |
| size | number | bytes, ≥ 0 |
| text | string \| undefined | omitted for unsupported or oversized files |

`PreviewRequest = { files: ImportFile[] }` (1..maxFiles).

## ImportDraft

`QuestionDraft` (003) with `category` and `subcategory` optional, plus `id?: string` (the file's
explicit id, used as the preferred id when well formed and free).

## ImportRow (preview response item)

| Field | Type | Notes |
|-------|------|-------|
| key | string | stable within one preview (`r1`, `r2`, …) |
| file | string | the ImportFile path |
| location | string \| undefined | `row 4` (CSV, header is row 1) or `item 2` (YAML/JSON list) |
| status | `new` \| `duplicate` \| `needs-category` \| `error` \| `skipped` | |
| draft | ImportDraft \| undefined | set for `new`, `duplicate`, `needs-category` |
| guess | `file` \| `keywords` \| `none` \| undefined | how category/subcategory were chosen |
| note | string \| undefined | e.g. `The file's category "finance" is not in the taxonomy.` |
| duplicateOf | `{ kind: 'question', id, title }` \| `{ kind: 'row', key, label }` \| undefined | |
| errors | `{ field?: string, message: string }[]` | file keys (`follow_ups`); empty unless `error`/`skipped` |

Status rules: `skipped` = unsupported extension; `error` = unreadable, oversized, invalid file
or row; else `duplicate` when a match exists (wins over needs-category); else `needs-category`
when no category could be chosen; else `new`.

`PreviewResponse = { rows: ImportRow[], fileCount: number, questionCount: number }` where
`fileCount` counts files read (not skipped) and `questionCount` rows with a draft.

## ConfirmRequest / ImportResult

- `ConfirmRequest = { source: string, items: { draft: ImportDraft & { category, subcategory } }[] }`
  (1..maxQuestions items). Order = review order.
- `ImportResult = { collection: CollectionSummary, questions: { id, title, path }[], folders: string[] }`
  where `folders` are the distinct `questions/<category>/<subcategory>` folders written.
- Errors: 422 `validation_failed` with `fields: [{ field: 'items.<i>.<draftKey>', message }]`;
  409 `no_library`/`read_only`; 422 `not_writable`; 413 `too_large` (new code) for oversize
  bodies or too many files/items.

## Review state (web)

Per row: `{ checked: boolean, choice?: { category, subcategory } }`. Initial: checked iff status
`new`; choice from the draft. Choosing a category on a `needs-category` row checks it; rows
without a choice cannot be checked; `error`/`skipped` rows are never checked. "Import N" counts
checked rows. Done counts: imported, skipped duplicates (duplicate rows left unchecked), with
errors (`error` rows), left unchecked (other unchecked rows), skipped files (`skipped`).

## Question file written

003's format, with `source: imported`; key order as 003 (`id, title, category, subcategory,
tracks, levels, difficulty, tags, signals, follow_ups, source`). Only known fields are written.

## Collection file written

```yaml
name: "Imported: em-questions.csv (2026-12-21)"
description: 3 questions imported from em-questions.csv on 2026-12-21.
kind: hand
questions:
  - tell-me-about-a-failed-launch
  - ...
```

## Taxonomy (002, extended)

Category and subcategory gain optional `keywords: string[]` used only by the import category
guess (R3).
