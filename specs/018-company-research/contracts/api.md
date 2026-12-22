# API contract: Company research (018)

Base `http://127.0.0.1:<PORT>/api`. Schemas in `packages/shared/src/research.ts`. Errors use
`ApiError` (001). Every route answers 404 `not_found` for an unknown role.

## GET /api/roles/:slug/research

200 → `ResearchView`. Reads the newest brief file; never starts a run.

## POST /api/roles/:slug/research

Starts a run, or joins the running one. 200 → `application/x-ndjson` stream of `ResearchEvent`:
`started` first, then `done` (the brief was saved) or `failure` (nothing saved; earlier brief
kept). Errors before the stream: 409 `no_library` / `read_only`, 422 `not_writable`.

## PUT /api/roles/:slug/research/suggestions/:kind

`kind` ∈ values, persona, questions, level, process. Body `{ action: accept | dismiss | restore |
remove }`. 200 → `ResearchView`.

- 400 `invalid_request` — unknown kind or action.
- 409 `no_brief` — no valid brief; 409 `not_pending` — transition not allowed (questions accept
  says "Use Review questions to pick the questions to keep.").
- Accepting values writes `role.yaml`; accepting a persona writes a persona file and reloads
  content.

## GET /api/roles/:slug/research/questions

200 → `{ source: string, preview: PreviewResponse }` — the brief's reported questions as import
review rows (004 duplicate detection and category guess), `source` = "<Company> research".
409 `no_brief`; 409 `not_pending` when the questions suggestion is not pending.

## POST /api/roles/:slug/research/questions

Body `{ items: ConfirmItem[] }` (004 shape, 1–25 items). Writes each question with `source:
research`, `verified: false`, `source_url`; adds them to "Reported: <Company>" (created or
extended); marks the suggestion accepted with the collection id; one timeline event.
201 → `{ collection: CollectionSummary, questions: [{ id, title, path }], research: ResearchView }`.
422 `validation_failed` (fields `items.<i>.<field>`, nothing written); 409 `not_pending`.

## Changed

- `GET /api/roles/:slug` — `role.values` (CompanyValue[]).
- `GET /api/personas` — personas may carry `source`, `role`, `sources`.
- `GET /api/questions`, `GET /api/questions/:id` — `verified`, `sourceUrl` when set; `source`
  may be `research`.
- `GET /api/sessions/:id/feedback` — `report.values` when graded with company values.
- `POST /api/sessions` — 422 `invalid_setup` (field `persona`) for a persona tied to another role.
