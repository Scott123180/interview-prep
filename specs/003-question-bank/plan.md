# Implementation Plan: Question bank

**Branch**: `003-question-bank` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Turn the Question bank placeholder into three screens (bank, question detail, add/edit form)
and add the write side of the content library. The server gains a `questionBank/` module that
renders a question draft to the 002 file format, validates the rendered text with the same
parser and reference checks 002 uses at load (so what is written is exactly what loads back),
writes it atomically into the library folder, and reloads the content index before answering.
The same module writes hand-made collection files and computes the smart "Never practiced"
collection from the library's `sessions/` folder. The web app reads the 002 API plus the new
write and collection routes; the bank's view (tab, filter, collection, search) lives in the URL.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+ (25 on the dev machine), ESM

**Primary Dependencies**: existing only: Hono, zod 4, yaml 2 (rendering front matter and editing
collection YAML), gray-matter (through 002's parser), React 19, react-router 8. No new packages.

**Storage**: Markdown + YAML files in the library folder (`questions/<category>/<subcategory>/`,
`collections/`), read-only `sessions/`; the 002 in-memory index, reloaded after each write

**Testing**: Vitest (shared, server with temp-dir libraries, web with Testing Library and a
stubbed `fetch`); three headless Playwright journeys; axe checks extended to the new screens

**Target Platform**: local machine; server on 127.0.0.1; modern browsers

**Project Type**: web application (npm workspaces: `apps/server`, `apps/web`, `packages/shared`)

**Performance Goals**: a save is visible (file written, index reloaded, detail shown) in under
2 s (SC-002); 41 seed questions plus a few hundred library ones list instantly

**Constraints**: never write under the built-in content folder (SC-004); no new tokens unless
added to `docs/design-system.md`; works at 360 px; E2E ≤ 3 new journeys (SC-007)

**Scale/Scope**: 7 new API routes, 3 screens, about 120 new tests

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | Spec, clarify (D-038–D-042), plan, tasks before code; deviations logged | Pass |
| II. TDD, targeted, fast | Tests first per task; temp-dir libraries, in-process `app.request`, no sleeps; detail in unit tests | Pass |
| III. Headless E2E | Three journeys (browse/search → detail; add/edit writes a file; collections), headless; settings spec ordered after them (R7) | Pass |
| IV. Files are truth | Writes produce the documented Markdown/YAML formats, validated by the load-time schema and reference rules before writing; index reloaded from files | Pass |
| V. AI behind interfaces | No AI in this feature | Pass (n/a) |
| VI. Suggestions, not silent changes | No inference; every write is an explicit user action with a status message; unknown keys preserved | Pass |
| VII. Simple, accessible UI | One primary action per screen (Add question / Edit / Save); labels, tabs pattern, live status, 360 px; axe in both themes | Pass |
| VIII. Small, modular, typed | New `questionBank/` server module with one `index.ts`; it uses only `content/index.ts` exports (additive, R2); web `questionBank/` module; functions ≤ 30 lines | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/003-question-bank/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md  contracts/files.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── questionBankApi.ts        QuestionDraft, FieldError, CollectionSummary, collection
│                             requests, NEVER_PRACTICED_ID; ApiError gains `fields` + codes
└── index.ts                  re-export
apps/server/src/content/
├── index.ts                  + exports: validateQuestionSource, parseFrontMatter, slugify
├── library.ts                + ContentLibrary.roots() (built-in and library dirs)
└── validate.ts               parse + reference-check one question text against a snapshot
apps/server/src/questionBank/
├── index.ts                  public: createQuestionWriter, createCollectionStore,
│                             practicedQuestionIds, smart collection resolver
├── questionFile.ts           draft (+ preserved fields) → file text (front matter key order)
├── fieldErrors.ts            load issues → form field errors (follow_ups.2 → followUps)
├── ids.ts                    unique id and free file path (numeric suffix)
├── libraryFs.ts              safe paths inside the library, atomic write, remove
├── questionWriter.ts         create / update / remove a question file, then reload
├── collectionStore.ts        list summaries, create / update / remove collection files
└── practice.ts               ids named by sessions/*/session.md
apps/server/src/routes/
├── content.ts                GET /questions accepts smart collection ids (injected resolver)
└── questionBank.ts           POST/PUT/DELETE /questions, GET/POST /collections,
                              PATCH/DELETE /collections/:id
apps/server/src/app.ts        wires the routes
apps/web/src/api/request.ts   typed fetch → Result (shared by the new API clients)
apps/web/src/questionBank/
├── index.ts                  public: screens
├── api.ts                    question, taxonomy, scale, issues and collection calls
├── bankView.ts               URL params ⇄ view; breadcrumb text
├── QuestionBankScreen.tsx    header, tabs, search, issues notice, list
├── CategoriesPanel.tsx       category cards and subcategory chips
├── CollectionsPanel.tsx      collection cards, new collection form
├── QuestionList.tsx          breadcrumb, Clear, table with selection, collection actions
├── QuestionDetailScreen.tsx  detail, Edit, Delete / Revert, placeholders
├── QuestionFormScreen.tsx    add and edit form with inline errors
├── Tabs.tsx                  accessible tabs (arrow keys)
└── *.test.tsx / *.test.ts
apps/web/src/App.tsx          routes /question-bank, /new, /questions/:id, /questions/:id/edit
apps/web/src/styles/base.css  bank styles (tokens only)
e2e/question-bank.spec.ts     browse, filter, search → detail
e2e/question-edit.spec.ts     add, then edit a built-in question; files checked on disk
e2e/collections.spec.ts       create, add, open, remove, rename; Never practiced
playwright.config.ts          projects: `main`, then `settings` (R7)
```

**Structure Decision**: the architecture's layout. The write side is a new server feature module
(`questionBank/`) rather than code inside `content/`, so 002's module stays a read model and the
new module depends only on its public interface.

## Key design points

- **Validate by round-trip.** The writer renders the file text first, then runs it through
  002's `parseQuestion` and `questionProblems` against the current snapshot
  (`validateQuestionSource`). Any issue becomes a field error; nothing is written. A file that
  passes is by construction a file that loads (FR-019, FR-020, SC-003).
- **Reload before answering.** After writing, the route awaits `content.reload()` (single-flight,
  so a concurrent watcher reload just queues) and returns the question from the new snapshot
  (FR-021). The watcher's own reload of the same change is harmless.
- **Never the built-in folder.** All writes go through `libraryFs`, which resolves the target
  inside the library folder and refuses when the library folder is, or is inside, the built-in
  content folder (SC-004).
- **Atomic writes.** Write to a hidden temp file in the same folder, then rename. Hidden names are
  ignored by the 002 loader and watcher filter, so a half-written file is never loaded.
- **Smart collection id.** `smart:never-practiced`. File collection ids cannot contain `:`, so it
  can never clash (FR-030). `GET /api/questions?collection=smart:never-practiced` is resolved by
  an injected resolver in the content route.
- **View in the URL.** `/question-bank?tab=collections&collection=<id>`,
  `?category=<id>&subcategory=<id>`, `?q=<words>`; search uses `replace` navigation while typing.

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| 002's public interface grows (`roots()`, `validateQuestionSource`, `parseFrontMatter`, `slugify`) (D-043) | Writes need the library folder, and validation must be the load-time rules | Re-implementing parsing in `questionBank/` would let written and loaded formats drift; reaching into `content/parse.ts` breaks module boundaries |
| Content route takes an optional smart-collection resolver | The smart collection reads `sessions/`, which is not content | Teaching `content/` about sessions couples the read model to M2 data |
| Playwright split into two projects (`settings` after `main`) (D-044) | The settings journey moves the shared library folder; question-writing journeys must not race it | One server per spec file would double E2E startup time |
| Import button not shown until 004 (D-045) | The import screen does not exist yet | A link to a placeholder screen is a dead end |
| `createQuestionWriter` and `createCollectionStore` span more than 30 lines (converge T062) | Each is a factory whose body is a set of small inner functions (each under 30 lines) closing over the content library, plus the returned interface | Module-level functions would each need the content library passed in; the factory reads as one unit, like 002's `createContentLibrary` |
| `QuestionBankScreen` and `QuestionForm` render functions exceed 30 lines (converge T062) | Most lines are JSX markup for the screen layout; the logic (data loading, URL state, submit flow) is in hooks and pure modules (`useBankData`, `bankView.ts`, `questionForm.ts`) | Splitting the markup further would scatter one screen layout over several components with pass-through props |
