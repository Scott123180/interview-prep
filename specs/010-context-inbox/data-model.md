# Data model: Context inbox

API objects are camelCase; files use snake_case keys (D-123, D-137). Zod schemas live in
`packages/shared/src/inbox.ts` (files, AI answer) and `inboxApi.ts` (API).

## Limits (`INBOX_LIMITS`)

| Name | Value |
|------|-------|
| `textChars` | 200,000 characters of item text (paste or file) |
| `fileBytes` | 1,000,000 bytes per dropped or watched file |
| `title` | 120 characters |
| `quote` | 1,000 characters |
| `summary` | 300 characters |
| `questions` | 50 per suggestion; 200 per pasted text |
| `suggestions` | 30 per extraction |

## SuggestionKind

`new-role` · `stage` · `round` · `contact` · `level-name` · `questions` · `note`.
Role-dependent kinds: all but `new-role` and `questions`.

## SuggestionState

`pending` · `applied` (with `change`) · `dismissed` · `imported` (questions, with `collection`).

## Suggestion (API)

| Field | Type | Notes |
|-------|------|-------|
| `id` | string | `s1`, `s2`… unique in the item |
| `kind` | SuggestionKind | |
| `quote` | string | exact passage of the item text; for `questions` the first question's quote |
| `state` | SuggestionState | |
| `change` | string \| null | change id while applied |
| `collection` | string \| null | collection id once imported |
| kind fields | | below |

Kind fields (the same in the AI answer, the file (snake_case) and the edit body):

| Kind | Fields |
|------|--------|
| `new-role` | `company` (≤120), `title` (≤160), `track` (`em`\|`ic`), `levelName` (≤40 \| null), `jobDescription` (boolean: the item text is the job description) |
| `stage` | `stage` (one of the six stages) |
| `round` | `name` (≤80), `date` (YYYY-MM-DD \| null) |
| `contact` | `name` (≤80), `relation` (≤80 \| null), `email` (email \| null) |
| `level-name` | `levelName` (≤40) |
| `questions` | `questions`: 1–50 × { `text` (≤2,000), `quote`, `category` \| null, `subcategory` \| null, `tags` (string[] ≤ 10) } |
| `note` | `text` (≤2,000) |

## ExtractionAnswer (AI output, `ExtractionAnswerSchema`)

| Field | Type |
|-------|------|
| `summary` | string ≤ 300 (what the item is, one line) |
| `role` | { `slug`, `quote` } \| null — a slug from the given roles |
| `suggestions` | 0–30 × union of { `kind`, `quote`, kind fields } (nullable fields required as null) |

Checks after validation: unknown role slug → match ignored; each suggestion's quote (each
question's quote) must be found in the text (`findQuote`) else dropped (counted in `dropped`);
`new-role` dropped when a role matched.

## InboxItem (API)

| Field | Type | Notes |
|-------|------|-------|
| `id` | string | file stem `YYYY-MM-DD-slug` |
| `title` | string | |
| `source` | `paste` \| `drop` \| `watch` | |
| `fileName` | string \| null | original file name for drop and watch |
| `received` | ISO string | |
| `status` | `new` \| `processed` \| `dismissed` | new: not extracted or a suggestion pending |
| `role` | string \| null | slug of the role the item is about |
| `roleQuote` | string \| null | quote supporting the AI's role match |
| `extraction` | { `at`, `ai`: AiUsed, `summary`, `dropped` } \| null | |
| `suggestions` | Suggestion[] | |
| `text` | string | the body |
| `file` | string | absolute path of the item file |

Status rule: `dismissed` stays until restored; otherwise `processed` when extracted and no
suggestion is pending, else `new`.

## ChangeLine (`inbox/changes.jsonl`)

Apply line: `{ id, at, item, suggestion, role, type, summary, before, after }` where `type` is a
role-dependent SuggestionKind or `new-role`, and before/after:

| Type | before | after |
|------|--------|-------|
| `stage` | Stage | Stage |
| `round` | Round \| null (same name) | Round `{ name, date?, done }` |
| `contact` | Contact \| null (same name) | Contact `{ name, relation?, email? }` |
| `level-name` | string \| null | string |
| `note` | null | the note text |
| `new-role` | null | `{ slug }` |

Undo line: `{ id, at, undo: <change id> }`.

## ChangeView (API)

`{ id, at, item, itemTitle (null when the item is gone), suggestion, role, roleName (company ·
title, null when gone), type, summary, undoneAt: string | null }`, newest first, at most 20.

## InboxView (API, `GET /api/inbox`)

`{ library: boolean, folder: string | null (the watched folder path), items: InboxItem[] (newest
received first), issues: FileIssue[], changes: ChangeView[], roles: { slug, company, title,
stage, archived }[], extraction: AiUsed }`.

## Requests

- `AddItemRequest`: `{ kind: 'paste', text }` or `{ kind: 'file', name, text?, base64? }`
  (exactly one of `text`/`base64`; base64 only for `.pdf`).
- `ApplyRequest`: `{ edit?: <kind fields> }`.
- `SetRoleRequest`: `{ role: string | null }`.
- `ImportedRequest`: `{ collection: string }`.
- `PasteRequest` (import): `{ text }` (1–200,000 characters after trim).
- `PastePreview` (import): `{ preview: PreviewResponse, dropped: number, ai: AiUsed }`.
- `QuestionsPreview` (inbox): `{ source: string, preview: PreviewResponse }`.

## TimelineEvent additions (009)

Every event may carry `via` (≤ 160, the inbox item title). New kinds:
`{ at, kind: 'applied', text, via? }` and `{ at, kind: 'undone', text, via? }`.

## State transitions

Suggestion: pending → applied (Apply) → pending (Undo); pending → dismissed (Dismiss) → pending
(Restore); questions pending → imported (after the import). Item: new → processed (nothing
pending) → new (an undo or restore makes one pending); any → dismissed (Dismiss item) → new or
processed (Restore).
