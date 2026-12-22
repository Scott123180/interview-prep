# Implementation Plan: Context inbox

**Branch**: `010-context-inbox` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

A new server module `inbox/` keeps inbox items as library files (`inbox/<date>-<slug>.md`: YAML
front matter with source, status, role, extraction and suggestions; the text as the body), turns
pasted text, dropped files (`.txt`, `.md`, `.eml` through postal-mime, `.pdf` through unpdf) and
files saved in the watched `inbox/` folder into items, and runs one `forJob('extraction')`
structured call per item when the person presses Extract. The answer (summary, role match, typed
suggestions with quotes) is checked against the item text with 007's quote matcher (moved to
shared) and unknown role slugs; failing quotes are dropped and counted. Apply writes through the
roles module's write path (a new public `applyChange`, plus `create` with an inbox label), appends
a line to `inbox/changes.jsonl`, and marks the suggestion applied; Undo checks that the role field
still holds the applied value, reverts it, appends an `undone` timeline event and an undo line.
Timeline events gain an optional `via` label and two kinds (`applied`, `undone`). The question
import gains `previewEntries` (rows from records, the same review step) and `extractQuestions`
(one extraction call for pasted text, quotes checked); the Import screen gets the "Or paste text"
box and can open its review step on an inbox item's questions. The web app gets an `inbox/`
module: the Inbox screen (paste, drop, watched folder, privacy line, items with suggestions,
Done, recent changes with Undo).

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM

**Primary Dependencies**: existing (Hono, zod 4, yaml 2, gray-matter via content, chokidar,
React 19, react-router) plus two server dependencies: `postal-mime` 4 (MIT-0, no dependencies;
`.eml` parsing) and `unpdf` 3 (MIT, no dependencies, bundles pdf.js; PDF text). Research R2.

**Storage**: library `inbox/<id>.md` (rewritten atomically), `inbox/changes.jsonl` (append-only),
`inbox/done/` (originals of watched files). Role writes go to 009's `roles/<slug>/role.yaml` and
`timeline.jsonl` through the roles module.

**Testing**: Vitest. Shared: inbox file schema, suggestion and answer schemas, key conversion,
quote matcher (moved). Server: file text conversion (txt, md, eml, pdf, refused types), item file
parse/render round trip, ids, the scan/adoption against temp folders with an injected watch
source, extraction with the fake provider (scripted success, bad quotes, unknown role, failure
kinds, re-extract merge), apply rules per kind (pure), undo rules (pure, including "changed
since"), change log read/append, the service against temp libraries, routes in-process, the
fake provider's `cases` entries, question preview from records and pasted-text extraction. Web:
suggestion sentences and edit forms (pure), Inbox screen (add, extract, apply, edit, dismiss,
undo, failure, no library), Import paste box and inbox-questions entry. E2E (headless, fake
provider): `e2e/inbox.spec.ts` with three journeys (email apply + undo, JD new role, Import
paste → review).

**Target Platform**: local machine, server on 127.0.0.1

**Project Type**: web application (npm workspaces)

**Performance Goals**: listing 200 items under 1 s (one readdir, stat-checked parse cache);
extraction is one AI call (120 s limit).

**Constraints**: no AI call without Extract; functions ≤ 30 lines except Complexity Tracking;
360 px; suite well under 300 s.

**Scale/Scope**: 11 API routes (inbox) + 1 (import extract); 1 new screen, 1 extended screen,
4 prompt files, 2 dependencies.

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-131–D-136), plan decisions (D-137–D-146) logged | Pass |
| II. TDD, targeted, fast | tests first per task; temp folders, fake provider, injected watcher, no sleeps; three short E2E journeys | Pass |
| III. Headless E2E | `e2e/inbox.spec.ts` against the fake provider and a seeded temp library | Pass |
| IV. Files are truth | items, change log and originals are library files; schemas validated at load with file and field; prompts are files | Pass |
| V. AI behind interfaces | `forJob('extraction')` only; zod-validated answers; typed failures, no fallback; the screens name the provider and model the text goes to | Pass |
| VI. Suggestions | every suggestion shows its quote; nothing changes until Apply; every apply is logged with Undo; questions go through the import review | Pass |
| VII. Simple, accessible UI | one primary action per state; labeled regions, status messages, keyboard-only flows; 360 px | Pass |
| VIII. Small, modular, typed | `inbox/` server and web modules with `index.ts`; roles, questionImport and content gain small public exports instead of exposing internals | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/010-context-inbox/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/files.md  contracts/api.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── quotes.ts             findQuote (moved from server feedback/quotes.ts, D-139)
├── inbox.ts              limits, sources, statuses, suggestion kinds; file schemas (snake_case);
│                         ExtractionAnswer schema; key conversion
├── inboxApi.ts           InboxItem, Suggestion, InboxView, ChangeView, requests
├── roles.ts              TimelineEvent: optional `via`; kinds `applied`, `undone`
├── importApi.ts          PasteRequest, PastePreview
└── index.ts              re-exports
prompts/extraction/       inbox-system.md, inbox-item.md, questions-system.md, questions-text.md
apps/server/src/
├── ai/fake/provider.ts   `cases` entries chosen by prompt text (test mode only, D-143)
├── content/index.ts      exports createDebouncedWatcher
├── feedback/quotes.ts    removed; feedback imports findQuote from shared
├── roles/                + applyChange(slug, rule), create(input, { via }); index exports Change
├── questionImport/
│   ├── preview.ts        + previewEntries(label, records, deps)
│   ├── pasted.ts         extractQuestions(ai, text, taxonomy) → entries + dropped (new)
│   └── importer.ts       + previewRecords(label, records), previewPasted(text)
├── inbox/
│   ├── index.ts          public: createInbox, inboxWatchSource
│   ├── fileText.ts       textOfFile(name, bytes) → { title, text } | refusal (txt, md, eml, pdf)
│   ├── itemFile.ts       readItemText / renderItemFile (pure), item ids
│   ├── changeLog.ts      read lines, appendApply, appendUndo (file)
│   ├── scan.ts           list items, adopt watched files, issues
│   ├── extraction.ts     prompts, request text, answer → suggestions (quote checks)
│   ├── rules.ts          apply and undo rules per kind (pure, on Role)
│   ├── view.ts           InboxView from items, changes, roles (pure)
│   ├── watch.ts          inbox watch source (chokidar, depth 0)
│   └── service.ts        list, add, extract, setRole, apply, dismiss, restore, dismissItem,
│                         undo, questionsPreview, markImported
├── routes/inbox.ts       /api/inbox…
├── routes/import.ts      + POST /api/import/paste
├── app.ts                wires the inbox (watch source injectable)
└── index.ts              passes inboxWatchSource
apps/web/src/
├── inbox/
│   ├── index.ts          InboxScreen
│   ├── api.ts            client for contracts/api.md
│   ├── format.ts         suggestion sentences, source labels (pure)
│   ├── editForm.ts       suggestion ↔ edit fields, validation (pure)
│   ├── InboxScreen.tsx   AddPanel.tsx  ItemCard.tsx  SuggestionRow.tsx  SuggestionEdit.tsx
│   ├── ChangesPanel.tsx
│   └── fixtures.ts       test-only
├── questionImport/       ChooseSourceStep paste box; ImportScreen paste and ?inbox= entry
├── roles/format.ts       sentences for `applied`, `undone`, `via`
├── shell/destinations.ts Inbox built (milestone null)
├── App.tsx               /inbox
└── styles/base.css       inbox layout
e2e/fixtures/library/roles/larkspur-systems-engineering-manager/   role.yaml, timeline.jsonl
e2e/fixtures/library/inbox/   three fixture items (extracted, new from watch, processed)
e2e/fixtures/ai-script.yaml   + extraction answers (cases by pasted text)
e2e/inbox.spec.ts         three journeys
e2e/screenshots/capture.screenshot.ts   + Inbox with fixture items (nav capture), import paste
docs/architecture.md      inbox module paragraph
```

**Structure Decision**: one server module `inbox/` and one web module `inbox/`, each with an
`index.ts`. The server module uses only public interfaces: `roles/` (list, get, create,
applyChange, setArchived), `questionImport/` (importer.previewRecords), `content/`
(`roots`, `parseFrontMatter`, `slugify`, `createDebouncedWatcher`), `questionBank/`
(`writeFileAtomic`, `writableLibrary`, `serialized`, `BankError`), `ai/` (`forJob`, `prompts`,
`isAiFailure`) and shared (`findQuote`).

## Key design points

- **Items** (`itemFile.ts`): front matter keys snake_case (D-123's convention); the body is the
  item text, stored trimmed so it reads back exactly. Ids `<YYYY-MM-DD>-<slug>` (local received
  day; slug from the title, 50 characters, `-2`… when taken). A top-level `.md` whose front
  matter has `received` is an item; anything invalid in it is an issue and the file is never
  touched.
- **Scan and watch** (`scan.ts`, `watch.ts`): `scan()` lists `inbox/` top level (hidden names,
  folders and `changes.jsonl` skipped), parses items through a stat-keyed cache (008/009
  pattern), and adopts every other supported file: text conversion → new item (source `watch`,
  `file_name`) → original moved to `inbox/done/` (renamed `-2`… on collision). Unsupported or
  unreadable files become issues and stay. `scan()` runs inside the inbox queue on every list
  and when the debounced watcher (content's `createDebouncedWatcher` with an injectable
  `WatchSource`; real source: chokidar on `inbox/`, depth 0) settles. The watched folder follows
  the library folder: each list re-targets the watcher when the library changed.
- **File text** (`fileText.ts`): `.txt`/`.md` as UTF-8; `.eml` via postal-mime → "From: …\nTo:
  …\nDate: …\nSubject: …\n\n<text>" (HTML-only bodies stripped to text); `.pdf` via unpdf
  `extractText(..., { mergePages: true })`, refused when empty. Limits: 1 MB per file, 200,000
  characters of text.
- **Extraction** (`extraction.ts`): system prompt `extraction/inbox-system`, request
  `extraction/inbox-item` with title, source, today, the roles (one line each: slug, company,
  title, stage, level name) and the text. Answer schema `ExtractionAnswerSchema` (shared): a
  union of suggestion shapes with nullable fields (`anyOf` in JSON Schema, research R3). Checks:
  `findQuote` per suggestion and per question (exact passage stored), role match slug must be a
  library role, a new-role proposal is dropped when a role is matched. Suggestion ids `s1`… after
  the highest existing one. Timeout 120 s. One extraction per item at a time (409 `busy`).
  Re-extract keeps applied, dismissed and imported suggestions and replaces pending ones; the
  item's role is set from the match only when it has none.
- **Apply** (`rules.ts`, `service.ts`): inside the inbox queue: read the item from disk, the
  suggestion must be pending (409 otherwise), merge the optional edit (validated per kind with the
  role form's field rules), then:
  - `new-role` → `roles.create({ company, title, track, levelName, jobDescription }, { via })`;
    item role = new slug;
  - others need the item's role (409 `no_role`) → `roles.applyChange(slug, rule)`; the rule reads
    the role from disk (009's queue) and returns the change plus `before`/`after`, or throws 409
    `no_change` (stage already equal; round, contact or level name already as suggested).
  Then append the change line, mark the suggestion `applied` with the change id, recompute the
  item status, write the item.
- **Undo** (`rules.ts`): the change must be an apply not yet undone. Per type: stage reverts
  when the role's stage equals `after`; round/contact: the entry with that name must equal
  `after`, then it is replaced by `before` or removed; level name reverts when equal to `after`;
  note appends `undone` only; new role archives the role (D-133). Mismatch → 409
  `changed_since`, role gone → 404 naming the role. Then append the undo line, set the
  suggestion back to pending (when its item and suggestion still exist), recompute status.
- **Timeline** (`roles.ts` shared): every event may carry `via` (the item title, ≤ 160
  characters). Inbox applies write: stage → `stage` event; note → `note`; new role → `created`;
  round, contact, level name → `applied` with a sentence ("Round added: Phone screen, Jan 6").
  Undo writes `undone` with "Undid: <summary>".
- **Questions**: `previewEntries(label, entries)` builds the same rows as a file import with
  locations "question N". Paste in Import: `POST /api/import/paste` → `extractQuestions` (prompts
  `extraction/questions-system` + `extraction/questions-text`, schema `{ questions: [{ text,
  quote, category, subcategory, tags }] }`, quotes checked) → preview + `dropped` + AI used.
  Inbox questions: `GET /api/inbox/items/:id/suggestions/:sid/preview` → the item title as
  source + rows from the stored questions; after the import the web posts `imported` with the
  collection id.
- **Fake provider** (D-143): a `complete` entry `{ cases: [{ when, answer }] }` answers with the
  first case whose `when` occurs in the request prompt (else `crashed`), so E2E journeys with
  different pasted texts get different scripted extractions.
- **Web**: Inbox screen layout per wireframe: a two-column add panel (drop zone + file chooser;
  paste box + Add + watched folder line), a privacy line naming the extraction provider and
  model, "Needs your OK" item cards, "Done" (compact list with Restore), "Recent changes" with
  Undo. It refetches the view on window focus and every 10 s while open so watched files show.
  Item card: title, source and date, "About" select (roles + "No role"), Extract / Extract again
  (confirm) / busy / failure with Try again, summary, dropped note, suggestion rows (sentence,
  quote, Apply/Edit/Dismiss or Applied+Undo / Dismissed+Restore / Imported+link), Dismiss item.
  The first item's primary button is the screen's primary action (Add when the list is empty).
  Import: ChooseSourceStep gains "Or paste text" (textarea, "Find questions", privacy line);
  `?inbox=<id>&suggestion=<sid>` loads the inbox preview straight into the review step.

## Plan decisions (logged in docs/decisions.md)

- D-137: item files are Markdown with snake_case front matter holding the suggestions and their
  states; the body is the text; status kept current on every write.
- D-138: watched-folder pickup scans on each list and on a debounced chokidar watch of `inbox/`
  (injectable `WatchSource`); the Inbox screen refreshes on focus and every 10 s.
- D-139: 007's quote matcher moves to `packages/shared/src/quotes.ts` so feedback, inbox and
  import share one implementation.
- D-140: roles module gains public `applyChange(slug, rule)` and `create(input, { via })`; every
  inbox write to a role goes through them (009's queue, disk read, atomic write, timeline append).
- D-141: timeline events gain optional `via` and kinds `applied` and `undone`; the timeline stays
  append-only, so undoing a note adds an `undone` line.
- D-142: suggestions are matched to roles per item (one role per item, editable), not per
  suggestion.
- D-143: the fake provider accepts `cases` entries chosen by prompt text (test mode only).
- D-144: add `postal-mime` and `unpdf` to the server.
- D-145: pasted-text questions use their own prompt pair and schema in `questionImport/`, and
  the inbox reuses only the import's preview; the paste source label is "pasted text".
- D-146: Undo refuses (409 `changed_since`) when the role's field no longer holds the applied
  value, rather than overwriting a later change.

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| `createInbox` service closure past 30 lines | Holds the queue, parse cache, watcher and running-extraction set shared by small inner functions (each ≤ 30 lines) | Threading the state through free functions adds parameters to every call |
| Two new dependencies (`postal-mime`, `unpdf`) | Correct MIME decoding (charsets, quoted-printable, base64, multipart) and PDF text are hard to hand-roll | A hand-written parser would miss encodings; both packages are small, maintained and dependency-free |
