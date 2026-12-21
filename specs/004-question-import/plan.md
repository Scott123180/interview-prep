# Implementation Plan: Question import

**Branch**: `004-question-import` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Add the Import screen (`/question-bank/import`, wireframe `import`): choose files or a folder,
review what was found, confirm. The browser reads the chosen files as text and posts them to a
new server module `questionImport/`, which parses each format as plain data (002's YAML-only
front matter parser, `yaml`, `JSON.parse`, `csv-parse`), maps fields to a question draft,
guesses the category from explicit fields or taxonomy keywords, flags normalized-text
duplicates, and validates each draft through 003's writer, returning one row per question or
problem. Nothing is written until the person confirms; then 003's writer writes the whole batch
(all or nothing, one index reload) and 003's collection store creates a hand-made collection for
it. The Question bank gets its Import link back.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+ (25 on the dev machine), ESM

**Primary Dependencies**: existing (Hono 5 incl. `hono/body-limit`, zod 4, yaml 2, gray-matter
through 002, React 19, react-router 8) plus **`csv-parse` 7** on the server (D-057)

**Storage**: Markdown question files and a YAML collection file in the library folder, written
through 003's `questionBank/` module; the 002 index, reloaded once per import

**Testing**: Vitest (shared schemas; server units for each format, guess, duplicates, preview
and confirm with temp-dir libraries and `app.request`; web screen tests with stubbed `fetch` and
jsdom `File`s); two headless Playwright journeys; the a11y spec gains the import screen

**Target Platform**: local machine; server on 127.0.0.1; modern Chromium/Firefox/Safari (folder
pick via `webkitdirectory`, supported by all three)

**Project Type**: web application (npm workspaces)

**Performance Goals**: preview of 1,000 rows and confirm of 1,000 questions each well under 2 s
(one reload per batch)

**Constraints**: untrusted input (R2): no code evaluation, 1 MB/file, 5 MB/batch, 200 files,
1,000 questions, 6 MB request bodies; writes only inside the library's `questions/` and
`collections/`; 360 px; E2E ≤ 2 journeys; suite well under 300 s

**Scale/Scope**: 2 API routes, 1 screen with 3 steps, about 90 new tests

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-051–D-055), plan, tasks before code; deviations logged | Pass |
| II. TDD, targeted, fast | tests first per task; parsing and rules unit-tested; E2E only for journeys | Pass |
| III. Headless E2E | two journeys, headless, fixture files under `e2e/fixtures/import/` | Pass |
| IV. Files are truth | writes the 002/003 Markdown and YAML formats, validated by the load-time rules; keywords live in `taxonomy.yaml` | Pass |
| V. AI behind interfaces | no AI; paste-to-extract deferred to 010 | Pass (n/a) |
| VI. Suggestions, not silent changes | guesses shown with their origin and editable; nothing written before confirm; duplicates unchecked | Pass |
| VII. Simple, accessible UI | one primary action per step; labels, `aria-current="step"`, focus moves to the step heading, status region; 360 px; axe | Pass |
| VIII. Small, modular, typed | new `questionImport/` server and web modules with `index.ts`; they use `content/index.ts` and `questionBank/index.ts` only; functions ≤ 30 lines (exceptions below) | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/004-question-import/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md  contracts/ui.md  contracts/files.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── importApi.ts              IMPORT_LIMITS, ImportFile, PreviewRequest, ImportDraft, ImportRow,
│                             PreviewResponse, ConfirmRequest, ImportResult
├── content.ts                Category/Subcategory gain optional `keywords`
├── api.ts                    ApiErrorCode gains `too_large`
└── index.ts                  re-export
content/taxonomy.yaml         keywords per subcategory (and category)
apps/server/src/questionBank/
├── questionWriter.ts         + check(draft), createMany(items), removeMany(ids)
├── collectionStore.ts        create(name, { description, questions }?)
└── errors.ts                 status 413
apps/server/src/questionImport/
├── index.ts                  public: createImporter
├── normalize.ts              normalizeText (duplicates), source label cleanup
├── records.ts                raw record → ImportDraft + field errors (aliases, lists)
├── formats.ts                markdown / yaml / json / csv → raw records with locations
├── categorize.ts             explicit category resolution and keyword guess
├── duplicates.ts             existing + in-batch matches
├── preview.ts                files → ImportRow[] (limits, skipped, errors, checks)
└── importer.ts               preview + confirm (createMany, collection, rollback)
apps/server/src/routes/import.ts   POST /import/preview, POST /import (body limit)
apps/server/src/app.ts             wires the routes
apps/web/src/questionImport/
├── index.ts                  public: ImportScreen
├── api.ts                    previewImport, confirmImport
├── selection.ts              File[] → ImportFile[] + source label (hidden, types, sizes)
├── review.ts                 review state: initial checks, toggle, choose category, counts
├── ImportScreen.tsx          stepper, status region, step focus
├── ChooseSourceStep.tsx      file/folder inputs, drop zone, chosen list, format help
├── FormatHelp.tsx            inline formats (contracts/files.md)
├── ReviewStep.tsx            the table
├── DoneStep.tsx              counts, links
└── *.test.ts(x)
apps/web/src/App.tsx           route /question-bank/import
apps/web/src/questionBank/QuestionBankScreen.tsx   Import link
apps/web/src/styles/base.css   stepper, drop zone, review table (tokens only)
e2e/fixtures/import/           questions.csv, questions.yaml, questions.json, question.md,
                               mixed.csv (duplicates + errors), notes.txt
e2e/question-import.spec.ts    the two journeys
e2e/a11y.spec.ts               + /question-bank/import (both themes, 360 px)
```

**Structure Decision**: a new feature module `questionImport/` on both sides. It reads through
`content/index.ts` and writes only through `questionBank/index.ts`, whose public interface grows
by three writer methods and one collection option, so the file format still has a single
implementation (D-043).

## Key design points

- **Server-side parsing** (R1) with plain-data parsers and limits (R2).
- **Validation by 003's round-trip** (`writer.check`), so a row that previews cleanly is a file
  that loads (SC-004).
- **All or nothing** (R6): `createMany` validates everything before writing, removes what it
  wrote on a write failure, reloads once; a collection failure triggers `removeMany`.
- **Never override**: imported ids are chosen free against the index, the batch and the disk;
  an explicit id in a file is only a preference (FR-020).
- **Guess is data-driven** (R3): taxonomy `keywords`.

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| New dependency `csv-parse` (D-057) | The brief requires a real CSV parser (quotes, embedded commas and line breaks, BOM) | A hand-written splitter mis-parses quoted cells |
| 003's `QuestionWriter` gains `check`, `createMany`, `removeMany`; `CollectionStore.create` takes optional contents | Import must validate and write through the one file-format implementation, in one batch with one reload | Calling `create` per question reloads up to 1,000 times and leaves partial batches |
| 002's taxonomy schema gains optional `keywords` (D-056) | The category guess needs synonyms; content is data | A synonym table in code is not user-extendable |
| Import routes get their own 6 MB body limit and a new `too_large` (413) code | Untrusted uploads must be bounded before parsing | A global limit would also cap unrelated routes |
| `useImportFlow` (about 50 lines) and `ChooseSourceStep` (about 40) exceed 30 lines | The hook's body is a set of small inner actions (read, import, restart; each under 30 lines) over shared state, like 003's factories (D-049); the step's extra lines are JSX markup | Splitting the hook would pass the same six state setters between functions; splitting the markup scatters one form over pass-through components |
| Wireframe deviations: no paste box (D-055), category folders instead of `questions/imported/<date>/` (D-052), folder drop not expanded (D-058) | See decisions | — |
