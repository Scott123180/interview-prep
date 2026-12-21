# API contract: Content library (002)

Read-only. Base `http://127.0.0.1:<PORT>/api`. Shapes in [../data-model.md](../data-model.md);
zod schemas in `packages/shared/src/contentApi.ts`. Errors use the `ApiError` shape from 001.

## GET /api/questions

Query (all optional): `category`, `subcategory`, `track` (`em`|`ic`), `level`, `tag`,
`difficulty` (`easy`|`medium`|`hard`), `source` (`built-in`|`mine`|`imported`|`ai`),
`collection` (collection id), `q` (search words).

- 200 → `{ "questions": QuestionSummary[], "total": number }` in standard order.
- 400 → `invalid_request` with `field` set to the parameter (bad enum value, repeated parameter
  or unknown `collection`).

Unknown `category`, `subcategory`, `level` or `tag` values are not errors; they match nothing.

## GET /api/questions/:id

- 200 → `Question`.
- 404 → `not_found`, message `No question with id "<id>".`

## GET /api/taxonomy

200 → `TaxonomyWithCounts` (`{ total, categories: [{ id, name, description?, questionCount,
subcategories: [{ id, name, questionCount }] }] }`).

## GET /api/scale

200 → `Scale`.

## GET /api/content/issues

200 → `{ "issues": LoadIssue[], "loadedAt": ISO-8601 string }`.
