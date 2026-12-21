# Data model: Question bank (003)

Builds on [002's data model](../002-content-library/data-model.md) (Question, Collection,
Taxonomy, Scale, LoadIssue). New zod schemas live in `packages/shared/src/questionBankApi.ts`.

## QuestionDraft (API request body for add and edit)

| Field | Type | Rules |
|-------|------|-------|
| title | string | optional; blank means "derive from the first line of text" |
| text | string | required, non-empty after trim (Markdown) |
| category | string | must be a taxonomy category id |
| subcategory | string | must be a subcategory of `category` |
| tracks | (`em`\|`ic`)[] | at least one, unique |
| levels | string[] | each a level id on the scale; empty = any level |
| difficulty | `easy`\|`medium`\|`hard` \| undefined | |
| tags, signals, followUps | string[] | blank entries removed before validation |

The transport schema checks types only; the content rules (R2) run on the rendered file.

## FieldError and ApiError additions

`FieldError = { field: QuestionDraft key | 'name' | 'form', message: string }`.
`ApiError.error` gains optional `fields: FieldError[]`. New `ApiErrorCode`s:
`validation_failed` (422), `read_only` (409), `no_library` (409), `write_failed` (500).
(`not_writable` already exists and is reused with 422.)

## Question file written (library)

`questions/<category>/<subcategory>/<file>.md`, where `<file>` is the id (or the id with a
numeric suffix when that name is taken). Front matter per R1 of research.md. Preserved on edit:
`rubric`, `source`, `starter_code`, `tests`, and unknown keys of an existing library file.

State transitions of one question id:

```text
(none) --add--> library(mine)
built-in --edit--> built-in + library copy (library wins; source stays built-in)
library --edit--> library (rewritten; moved when category/subcategory changed)
library copy --delete ("Revert to built-in")--> built-in
library(mine) --delete--> (none)
```

## CollectionSummary (API)

| Field | Type | Notes |
|-------|------|-------|
| id | string | file id, or `smart:never-practiced` |
| name | string | |
| description | string \| undefined | |
| kind | `hand`\|`coach`\|`import`\|`smart` | |
| questionCount | number | questions the collection currently lists (after filters) |
| editable | boolean | `kind === 'hand'` and it has a question list |
| deletable | boolean | editable and its file is in the library |
| origin | `built-in`\|`library` \| undefined | undefined for computed (smart) collections |
| path | string \| undefined | relative file path; undefined for computed collections |

Order: file collections by name (locale compare), then computed smart collections.

## Collection requests

- `CreateCollectionRequest = { name: string }` (non-empty after trim).
- `UpdateCollectionRequest = { name?: string, add?: string[], remove?: string[] }`; at least one
  key. `add` keeps known question ids only, appended in the given order, no duplicates; `remove`
  drops ids. A rename changes `name` only.

## Collection file written (library)

```yaml
name: Northwind loop
kind: hand
questions:
  - people-underperformer
  - design-rate-limiter
```

Editing an existing library file keeps its other keys and comments (edited as a `yaml`
`Document`). Editing a built-in hand collection writes a library copy with the same id.

## Practice record (read only)

`practicedQuestionIds(libraryDir): Set<string>` — the union of string entries in the `questions`
front matter list of every `sessions/*/session.md` (R6). "Never practiced" = every loaded
question whose id is not in the set.

## BankView (web, URL state)

`{ tab: 'categories' | 'collections', category?, subcategory?, collection?, q? }` from the query
string. Precedence: `q` (search replaces filters) > `collection` > `category`/`subcategory`.
Breadcrumb: `All questions` | `<Category>` | `<Category> › <Subcategory>` |
`Collections › <name>` | `Search: "<q>"`.
