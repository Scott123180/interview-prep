---
description: "Task list for 004-question-import"
---

# Tasks: Question import

**Input**: Design documents from `specs/004-question-import/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md,
contracts/ui.md, contracts/files.md

**Tests**: Required (constitution II, TDD). In every phase the test tasks come first and must
fail before the implementation task that follows them. Run only affected tests while working
(`npm run test:related -- <files>`, or the single Playwright spec). E2E specs are headless.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1–US5 from spec.md

---

## Phase 1: Setup

- [X] T001 Add `csv-parse` to apps/server/package.json dependencies (research R2, D-057) and create module skeletons apps/server/src/questionImport/index.ts and apps/web/src/questionImport/index.ts
- [X] T002 [P] Create fixtures in e2e/fixtures/import/: questions.csv (3 rows: one with category+subcategory, one with only a keyword-guessable text, one with `type` by name), questions.yaml (`questions:` list of 2), questions.json (list of 2), question.md (front matter + text), mixed.csv (a reworded-case/punctuation copy of a built-in question, the same new question twice, an empty text row, an unknown level), notes.txt; texts use words no other E2E spec searches for

---

## Phase 2: Foundational (shared schemas, taxonomy keywords, writer batch API)

- [X] T003 [P] Tests in packages/shared/src/importApi.test.ts: IMPORT_LIMITS values (data-model.md Limits); ImportFile.path length 1–500, ImportFile.size ≥ 0, ImportFile.text optional (data-model.md ImportFile.path, ImportFile.size, ImportFile.text); PreviewRequest needs 1..maxFiles files; ImportDraft has optional category/subcategory/id (data-model.md ImportDraft); ImportRow.status enum, ImportRow.guess enum, ImportRow.duplicateOf union, ImportRow.errors items (data-model.md ImportRow.key, .file, .location, .status, .draft, .guess, .note, .duplicateOf, .errors); ConfirmRequest needs 1..maxQuestions items with category and subcategory (data-model.md ConfirmRequest); ImportResult shape (data-model.md ImportResult.collection, .questions, .folders); taxonomy schema accepts optional `keywords` on categories and subcategories (data-model.md Taxonomy)
- [X] T004 Implement packages/shared/src/importApi.ts (data-model.md Limits, ImportFile.path/.size/.text, ImportDraft, ImportRow.key/.file/.location/.status/.draft/.guess/.note/.duplicateOf/.errors, PreviewResponse, ConfirmRequest, ImportResult), add `keywords` to CategorySchema and SubcategorySchema in packages/shared/src/content.ts, add `too_large` to ApiErrorCodes in packages/shared/src/api.ts, export from packages/shared/src/index.ts
- [X] T005 Add `keywords` lists to every category and subcategory in content/taxonomy.yaml (research R3, D-056); run apps/server/src/content/seed.test.ts to confirm the seed still loads
- [X] T006 [P] Tests in apps/server/src/questionBank/questionWriter.test.ts: `check(draft)` returns field errors for an unknown level and none for a valid draft, writes nothing; `createMany` writes every item with `source: imported` and one reload, picks ids free in the index, the batch and on disk (explicit preferred id used when free, suffixed when taken, ignored when malformed like `../../x`), never replaces an existing question; any invalid item → 422 `validation_failed` with `items.<i>.<field>` and nothing written; a failing write removes the files already written; `removeMany` removes library files and reloads once
- [X] T007 Implement `check`, `createMany`, `removeMany` in apps/server/src/questionBank/questionWriter.ts and export the item type from apps/server/src/questionBank/index.ts (research R5, R6; data-model.md ImportDraft.id)
- [X] T008 [P] Tests in apps/server/src/questionBank/collectionStore.test.ts: `create(name, { description, questions })` writes `kind: hand` with the description and the listed ids in order; a taken id gets a numeric suffix
- [X] T009 Implement the optional contents of `create` in apps/server/src/questionBank/collectionStore.ts; add status 413 to apps/server/src/questionBank/errors.ts

**Checkpoint**: shared types exist; the writer can validate and write a batch through the 003 file format.

---

## Phase 3: User Story 1 - Import a file and review what was found (P1) MVP

**Goal**: files → preview rows with guessed categories; nothing written.

**Independent Test**: preview a CSV of three questions via the API and in the screen; three checked rows with categories, library unchanged.

- [X] T010 [P] [US1] Tests in apps/server/src/questionImport/records.test.ts: aliases (`question`→text, `type`→category, `followUps`→follow_ups), lists from arrays or `;` strings, wrong shapes → error naming the field, unknown keys ignored, numbers as text (data-model.md ImportDraft)
- [X] T011 [US1] Implement apps/server/src/questionImport/records.ts
- [X] T012 [P] [US1] Tests in apps/server/src/questionImport/formats.test.ts: markdown front matter + body; `---js` → error, nothing evaluated; missing front matter → error; YAML list / `questions:` / single object with `item N` locations; invalid YAML → one file error; YAML alias bomb → error; JSON same shapes via JSON.parse; invalid JSON → error; CSV with header (case-insensitive), quoted commas and line breaks, BOM, empty lines, `row N` with header as row 1; CSV without a text/question column → file error (data-model.md ImportRow.location)
- [X] T013 [US1] Implement apps/server/src/questionImport/formats.ts (research R2)
- [X] T014 [P] [US1] Tests in apps/server/src/questionImport/categorize.test.ts: explicit id, `people_management`, `People management`; explicit subcategory by name; category without subcategory → keyword within it, else first subcategory; unknown explicit category → keyword guess with a note; keyword scoring (subcategory 2, category 1, taxonomy order on ties) using taxonomy `keywords`; no hits → none (data-model.md ImportRow.guess, ImportRow.note)
- [X] T015 [US1] Implement apps/server/src/questionImport/categorize.ts (research R3)
- [X] T016 [P] [US1] Tests in apps/server/src/questionImport/preview.test.ts with a temp-dir content library: rows in file then row order with keys; `new` rows carry drafts and guesses; field errors from `writer.check` become `error` rows naming file, location and file-key field (`follow_ups`); a stand-in category is used for rows without one; `fileCount`/`questionCount` (data-model.md PreviewResponse, ImportRow.status)
- [X] T017 [US1] Implement apps/server/src/questionImport/preview.ts and `createImporter().preview` in apps/server/src/questionImport/importer.ts; export from apps/server/src/questionImport/index.ts
- [X] T018 [P] [US1] Tests in apps/server/src/routes/import.test.ts for POST /api/import/preview: 200 rows; 400 for a malformed body; 413 `too_large` over the body limit; nothing written to the library (contracts/api.md)
- [X] T019 [US1] Implement apps/server/src/routes/import.ts (preview route with `bodyLimit`) and wire it in apps/server/src/app.ts
- [X] T020 [P] [US1] Tests in apps/web/src/questionImport/selection.test.ts: supported files read as text with relative paths; hidden files and files in hidden folders dropped; unsupported and oversized files sent without text; source label = folder name, single file name, or "<first> and N more"; over 200 files or 5 MB → a refusal message (data-model.md ImportFile.path, ImportFile.size, ImportFile.text, Limits)
- [X] T021 [US1] Implement apps/web/src/questionImport/selection.ts
- [X] T022 [P] [US1] Tests in apps/web/src/questionImport/review.test.ts: initial checked = `new` only; toggling; choosing a category on a needs-category row checks it; rows without a choice cannot be checked; error/skipped never checked; checked count; confirm items in review order with chosen categories (data-model.md Review state)
- [X] T023 [US1] Implement apps/web/src/questionImport/review.ts
- [X] T024 [P] [US1] Tests in apps/web/src/questionImport/ImportScreen.test.tsx (stubbed fetch): step list with `aria-current="step"`; Read files disabled until files are chosen; choosing files lists them; Read files posts the files and shows step 2 with "Found N questions in M files.", the table "Questions found", checkbox "Import <title>" checked, select "Category for <title>" preselected with option groups, status "New" plus guess origin; the step heading gets focus; the format help and the M3 paste note are shown; Question bank link (contracts/ui.md)
- [X] T025 [US1] Implement apps/web/src/questionImport/api.ts, ImportScreen.tsx, ChooseSourceStep.tsx, FormatHelp.tsx, ReviewStep.tsx; route `/question-bank/import` in apps/web/src/App.tsx; styles in apps/web/src/styles/base.css (tokens only)
- [X] T026 [P] [US1] Test in apps/web/src/questionBank/QuestionBankScreen.test.tsx: the header has an "Import" link to /question-bank/import (FR-001)
- [X] T027 [US1] Add the Import link to apps/web/src/questionBank/QuestionBankScreen.tsx (reverses D-045)

**Checkpoint**: a person can see what an import would do, without writing anything.

---

## Phase 4: User Story 2 - Confirm the import: files and a collection (P1)

**Goal**: confirmed rows become question files plus one hand-made collection; Done step.

**Independent Test**: confirm three rows; three files and a collection file exist; Done links to the collection.

- [X] T028 [P] [US2] Tests in apps/server/src/questionImport/importer.test.ts (confirm): writes files and a collection "Imported: <source> (<date>)" with an injected clock and the ids in order, description with the count; source label cleaned (control characters removed, 80 chars); `folders` listed; a collection failure removes the written questions; validation errors pass through as 422 (data-model.md ConfirmRequest, ImportResult.collection, ImportResult.questions, ImportResult.folders, Limits.maxSourceLabel)
- [X] T029 [US2] Implement `confirm` in apps/server/src/questionImport/importer.ts and apps/server/src/questionImport/normalize.ts (source label) (research R6, R7)
- [X] T030 [P] [US2] Tests in apps/server/src/routes/import.test.ts for POST /api/import: 201 with the result and files on disk; 422 with item fields and nothing written; 409 `no_library`; 413 for too many items
- [X] T031 [US2] Add the confirm route to apps/server/src/routes/import.ts
- [X] T032 [P] [US2] Tests in apps/web/src/questionImport/ImportScreen.test.tsx: changing a category sends it; "Import N questions" posts the checked rows in order; Done shows "Imported N questions.", the non-zero skipped counts and folders, "View in question bank" to `/question-bank?tab=collections&collection=<id>`; "Import more" returns to an empty step 1; a 422 keeps step 2 with the message in the status region; Back keeps the chosen files
- [X] T033 [US2] Implement apps/web/src/questionImport/DoneStep.tsx and the confirm flow in ImportScreen.tsx

**Checkpoint**: the MVP import works end to end.

---

## Phase 5: User Story 3 - Duplicates are flagged (P1)

**Goal**: normalized-text duplicates against existing questions and within the batch, unchecked by default.

**Independent Test**: preview a file holding a reworded-case copy of a built-in question and a repeated question.

- [X] T034 [P] [US3] Tests in apps/server/src/questionImport/normalize.test.ts and duplicates.test.ts: case, punctuation (Unicode), whitespace ignored; match on existing text or title → `{ kind: 'question', id, title }`; earlier batch row → `{ kind: 'row', key, label }`; empty normalized text never matches (data-model.md ImportRow.duplicateOf); previewing the same file after importing it marks every question row a duplicate (SC-002)
- [X] T035 [US3] Implement `normalizeText` in apps/server/src/questionImport/normalize.ts and apps/server/src/questionImport/duplicates.ts; apply in preview.ts (duplicate wins over needs-category)
- [X] T036 [P] [US3] Tests in apps/web/src/questionImport/ImportScreen.test.tsx: duplicate rows render unchecked with "Duplicate of “<title>”" / "Same as <file> <location>"; checking one includes it in the import

---

## Phase 6: User Story 4 - Rows with errors are listed (P1)

**Goal**: every problem visible with file, row/item and field; needs-category handling.

**Independent Test**: preview mixed.csv plus notes.txt and an oversized file.

- [X] T037 [P] [US4] Tests in apps/server/src/questionImport/preview.test.ts: unsupported extension → `skipped`; size over maxFileBytes or text missing → error without parsing; text over maxFileBytes despite a small declared size → error; more than maxFiles, maxBatchBytes or maxQuestions → `too_large`; hidden paths ignored; missing text row → "Missing question text." with field `text`; needs-category rows (data-model.md Limits, ImportRow.status, ImportRow.errors)
- [X] T038 [US4] Implement the limit, skipped and needs-category handling in apps/server/src/questionImport/preview.ts
- [X] T039 [P] [US4] Tests in apps/web/src/questionImport/ImportScreen.test.tsx: error rows read "<file>, <location>: <field> — <message>" with no checkbox or select; skipped rows say why; a needs-category row starts unchecked with a disabled checkbox until a category is chosen

---

## Phase 7: User Story 5 - Import a whole folder (P2)

**Goal**: folder pick with relative paths; collection named after the folder.

- [X] T040 [P] [US5] Tests in apps/web/src/questionImport/ImportScreen.test.tsx: the folder input has `webkitdirectory`; files chosen through it keep relative paths and the label is the folder name; the drop zone accepts dropped files
- [X] T041 [US5] Implement the folder input and drop zone in apps/web/src/questionImport/ChooseSourceStep.tsx (research R8)

---

## Phase 8: Polish & E2E

- [X] T042 [P] E2E journey 1 in e2e/question-import.spec.ts: Question bank → Import → choose the four format fixtures and mixed.csv → review (from file / guessed, duplicate unchecked, error rows, notes.txt skipped) → change one category → import → Done → View in question bank shows the collection; files on disk with `source: imported` (SC-001, SC-003, SC-004)
- [X] T043 [P] E2E journey 2 in e2e/question-import.spec.ts: choose the fixture folder → review lists rows with relative paths and notes.txt skipped → Back keeps the files (US5)
- [X] T044 [P] Add `/question-bank/import` to the axe pages and the 360 px check in e2e/a11y.spec.ts
- [X] T045 Update docs/architecture.md (import module, `csv-parse`), README file format note if any, and confirm functions ≤ 30 lines or justify them in plan.md Complexity Tracking
- [X] T046 Run `npm run test:all`: green, zero skipped, under 300 s

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 → US2; US3, US4 extend preview/screen after US1 (both touch preview.ts, so run in order); US5 after US1's screen.
- Within a phase, test tasks [P] precede their implementation task.

## Parallel Example

- T003, T006, T008 (different files) together; then T010, T012, T014 together.

## Implementation Strategy

MVP = Phases 1–4 (choose, review, confirm). Then duplicates (US3), errors (US4), folder (US5),
then E2E and polish.
