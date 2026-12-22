# API: Context inbox (010)

All JSON. Errors are the shared `ApiError`. `:id` must match `ENTITY_ID_PATTERN` and name an
item file, else 404 `not_found`. Writes without a library folder: 409 `no_library`. Invalid
bodies: 422 `validation_failed` with `fields`. Shapes in [../data-model.md](../data-model.md).

| Method | Path | Body | Answer |
|--------|------|------|--------|
| GET | `/api/inbox` | — | `InboxView` (scans the folder first) |
| POST | `/api/inbox/items` | `AddItemRequest` | 201 `InboxView`; 422 refused file (type, size, no text) |
| POST | `/api/inbox/items/:id/extract` | — | `InboxView`; 502 `ai_failed` (plain message, nothing written); 409 `busy` |
| PUT | `/api/inbox/items/:id/role` | `{ role: slug \| null }` | `InboxView`; 422 unknown role |
| POST | `/api/inbox/items/:id/suggestions/:sid/apply` | `ApplyRequest` | `InboxView`; 409 `not_pending`, `no_role`, `no_change` |
| POST | `/api/inbox/items/:id/suggestions/:sid/dismiss` | — | `InboxView` |
| POST | `/api/inbox/items/:id/suggestions/:sid/restore` | — | `InboxView` (dismissed → pending) |
| GET | `/api/inbox/items/:id/suggestions/:sid/preview` | — | `QuestionsPreview` (questions only) |
| POST | `/api/inbox/items/:id/suggestions/:sid/imported` | `{ collection }` | `InboxView` |
| PUT | `/api/inbox/items/:id/dismissed` | `{ dismissed: boolean }` | `InboxView` |
| POST | `/api/inbox/changes/:change/undo` | — | `InboxView`; 409 `changed_since`, `already_undone`; 404 role gone |

Body limit for `POST /api/inbox/items`: 2 MB (413 `too_large`).

## Import addition (004)

| Method | Path | Body | Answer |
|--------|------|------|--------|
| POST | `/api/import/paste` | `{ text }` | `PastePreview`; 502 `ai_failed`; 422 empty or too long |

## Role service additions (server-internal public interface)

```ts
applyChange(slug: string, rule: (role: Role, at: string) => Change | null): Promise<RoleDetail>;
create(input: RoleInput, options?: { via?: string }): Promise<RoleDetail>;
```

Added during implementation (D-148):

| Method | Path | Body | Answer |
|--------|------|------|--------|
| GET | `/api/import/paste` | — | `PasteInfo` `{ extraction: AiUsed }`: the extraction job's provider, model and effort, named by the Import paste box before anything is sent |
