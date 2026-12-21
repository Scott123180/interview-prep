# Data model: Content library (002)

File formats are the contract in [contracts/files.md](./contracts/files.md). This page lists the
in-memory and API shapes. All zod schemas live in `packages/shared/src/content.ts` (files) and
`packages/shared/src/contentApi.ts` (API).

## Ids

- Entity ids (question, category, subcategory, rubric, persona, collection):
  `^[a-z0-9]+(-[a-z0-9]+)*$`.
- Level ids: `^[a-z0-9]+(_[a-z0-9]+)*$` (`senior_em`).
- Missing id → derived from the file name: lowercase, non-alphanumerics to `-`, collapse and trim
  hyphens (`My Question.md` → `my-question`). A derived id that is still empty is an error on `id`.

## Origin and source

- `origin`: `built-in` | `library` (which root the file came from).
- `source` (questions): `built-in` | `mine` | `imported` | `ai`. Default `built-in` for
  built-in files, `mine` for library files.

## Question

| Field | Type | Notes |
|-------|------|-------|
| id | string | entity id |
| title | string | front matter `title`, else first non-empty line of text without leading `#` marks, cut to 120 chars |
| text | string | Markdown body, trimmed, non-empty |
| category, subcategory | string | must exist in the merged taxonomy (subcategory under that category) |
| tracks | (`em`\|`ic`)[] | non-empty, unique; default `[em, ic]` |
| levels | string[] | each on the scale; empty = any level |
| difficulty | `easy`\|`medium`\|`hard` \| undefined | |
| tags, followUps, signals | string[] | default `[]` |
| rubric | string \| undefined | must name a loaded rubric |
| starterCode | string \| undefined | |
| tests | { input, expected }[] \| undefined | |
| source | see above | |
| origin | see above | |
| path | string | relative to its root, `/`-separated |
| file | string | absolute path |

`QuestionSummary` = Question without `text`, `followUps`, `signals`, `rubric`, `starterCode`,
`tests`.

## Taxonomy

`{ categories: Category[] }`; Category `{ id, name, description?, subcategories: { id, name }[] }`.
Merged: built-in order first, then new library categories in file order; within a category the
same rule for subcategories. Library `name`/`description` replace built-in ones.

`TaxonomyWithCounts`: Category plus `questionCount`; each subcategory plus `questionCount`; plus
top-level `total`.

## Scale

`{ tracks: { em: Track, ic: Track } }`; Track `{ name, levels: { id, name, summary }[] }`
(levels non-empty, ids unique across both tracks).

## Rubric

`{ id, name, description?, categories: string[] (≥1, in taxonomy), dimensions: { id, name,
description, expectations?: Record<levelId, string> }[] (≥1) }` plus `origin`, `path`.

## Persona

`{ id, name, kind: interviewer|coach, pushback: low|medium|high (default medium), voice?,
description (Markdown body, may be empty) }` plus `origin`, `path`.

## Collection

`{ id, name, description?, kind: hand|coach|import|smart (default hand), questions?: string[],
filter?: QuestionFilter }` — exactly one of `questions` / `filter`. After reference checks,
`questions` holds only known ids (unknown ids are warnings). Plus `origin`, `path`.

## QuestionFilter / QuestionQuery

`{ category?, subcategory?, track?: em|ic, level?, tag?, difficulty?, source?, q? }`.
`QuestionQuery` (API) adds `collection?`. A collection filter combines with the query by AND.

## LoadIssue

`{ file: string (absolute), origin, field: string, message: string, severity: error|warning }`.
`field` is a dotted path (`follow_ups.2`, `categories.1.subcategories.0.id`) or `(file)`.
Issues are sorted by file then field.

## ContentSnapshot (server only)

`{ taxonomy, scale, questions: Map<id, Question> (in standard order), rubrics, personas,
collections, issues, loadedAt }`. Immutable once built. Standard order: category index in the
taxonomy, subcategory index, then title (locale compare), then id.
