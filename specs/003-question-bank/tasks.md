---
description: "Task list for 003-question-bank"
---

# Tasks: Question bank

**Input**: Design documents from `specs/003-question-bank/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md,
contracts/files.md, contracts/ui.md

**Tests**: Required (constitution II, TDD). In every phase the test tasks come first and must
fail before the implementation task that follows them. Run only affected tests while working
(`npm run test:related -- <files>`, or the single Playwright spec). E2E specs are headless.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1–US8 from spec.md

---

## Phase 1: Setup

- [x] T001 Create module skeletons: apps/server/src/questionBank/index.ts, apps/web/src/questionBank/index.ts, apps/web/src/api/request.ts (empty exports)
- [x] T002 Split Playwright into projects `main` (all specs except settings.spec.ts) and `settings` (depends on `main`) in playwright.config.ts (research R7, D-044); confirm `npm run test:e2e` still passes

---

## Phase 2: Foundational (shared schemas, content exports, web plumbing)

- [x] T003 [P] Tests in packages/shared/src/questionBankApi.test.ts: QuestionDraft accepts a full draft and defaults lists (data-model.md QuestionDraft.title, QuestionDraft.text, QuestionDraft.category, QuestionDraft.subcategory, QuestionDraft.tracks, QuestionDraft.levels, QuestionDraft.difficulty, QuestionDraft.tags/signals/followUps — transport types only); FieldError and ApiError `fields` (data-model.md FieldError); CollectionSummary (data-model.md CollectionSummary.id, .kind, .questionCount, .editable, .deletable, .origin, .path); collection requests (data-model.md Collection requests: name non-empty, update needs one key); NEVER_PRACTICED_ID contains `:`
- [x] T004 Implement packages/shared/src/questionBankApi.ts (data-model.md QuestionDraft.title, QuestionDraft.text, QuestionDraft.category, QuestionDraft.subcategory, QuestionDraft.tracks, QuestionDraft.levels, QuestionDraft.difficulty, QuestionDraft.tags/signals/followUps; data-model.md FieldError.field; data-model.md CollectionSummary.id, .name, .kind, .questionCount, .editable, .deletable, .origin, .path; data-model.md Collection requests), add the new ApiErrorCodes (`validation_failed`, `read_only`, `no_library`, `write_failed`) and optional `fields` in packages/shared/src/api.ts, export from packages/shared/src/index.ts
- [x] T005 [P] Tests in apps/server/src/content/validate.test.ts and apps/server/src/content/library.test.ts: `validateQuestionSource` returns the parsed question for a valid text and reference issues (unknown category, subcategory, level, rubric) for an invalid one; `parseFrontMatter` returns data and body, rejects `---js`; `slugify` matches the id-from-name rule; `ContentLibrary.roots()` reports the built-in and current library dirs, also after `setLibraryDir`
- [x] T006 Implement apps/server/src/content/validate.ts, `roots()` in apps/server/src/content/library.ts, export `parseFrontMatter` from apps/server/src/content/parse.ts and the new names from apps/server/src/content/index.ts (research R2, D-043)
- [x] T007 [P] Tests in apps/web/src/api/request.test.ts: success parsed by schema; ApiError (with `fields`) passed through; network failure → `unreachable`; unexpected body → `bad_response`
- [x] T008 Implement apps/web/src/api/request.ts (`request(schema, url, init)` → `Result<T>`, research R8)

**Checkpoint**: shared types exist; the content module exposes what the writer needs.

---

## Phase 3: User Story 1 — browse by category and subcategory, open a question (P1) MVP

**Goal**: the Question bank lists questions by category/subcategory with a breadcrumb; detail
shows everything about one question.

**Independent test**: with the seed only, chip → list → detail.

- [x] T009 [P] [US1] Tests in apps/web/src/questionBank/bankView.test.ts: URL params ⇄ view and breadcrumb text for all, category, subcategory, collection, search (data-model.md BankView precedence and breadcrumb)
- [x] T010 [US1] Implement apps/web/src/questionBank/bankView.ts (data-model.md BankView.tab, BankView.category, BankView.subcategory, BankView.collection, BankView.q; precedence and breadcrumb rules)
- [x] T011 [P] [US1] Tests in apps/web/src/questionBank/Tabs.test.tsx: tablist roles, arrow/Home/End keys move selection, only the selected tab is in the tab order
- [x] T012 [US1] Implement apps/web/src/questionBank/Tabs.tsx
- [x] T013 [US1] Implement apps/web/src/questionBank/api.ts (questions, question, taxonomy, scale, issues; collection calls added in US5) and a `useApi` hook in apps/web/src/questionBank/useApi.ts
- [x] T014 [P] [US1] Tests in apps/web/src/questionBank/QuestionBankScreen.test.tsx: header shows total and Add question link; Categories tab selected by default and Collections tab reachable (FR-002); category cards in taxonomy order with counts and chips (FR-003); chip lists the subcategory with breadcrumb (FR-004, FR-005); category name lists the category; Clear returns to all; rows show "Category › Subcategory" names and source, marking library copies (FR-006); empty result message with Clear (FR-009); loading and error states (FR-034)
- [x] T015 [US1] Implement apps/web/src/questionBank/QuestionBankScreen.tsx, CategoriesPanel.tsx and QuestionList.tsx; bank styles in apps/web/src/styles/base.css (tokens only)
- [x] T016 [P] [US1] Tests in apps/web/src/questionBank/QuestionDetailScreen.test.tsx: title, text, category › subcategory, tracks, level names from the scale, difficulty, tags, source, path and origin label (FR-010); signals and follow-ups with empty states (FR-011); placeholders and disabled "Practice this question" with "Coming in M2" (FR-012, D-038); Edit link; not-found message with a link back
- [x] T017 [US1] Implement apps/web/src/questionBank/QuestionDetailScreen.tsx
- [x] T018 [US1] Wire routes `/question-bank` and `/question-bank/questions/:id` in apps/web/src/App.tsx; mark question-bank built (`milestone: null`) in apps/web/src/shell/destinations.ts; update apps/web/src/shell/destinations.test.ts and AppLayout tests if they assume a placeholder
- [x] T019 [US1] E2E e2e/question-bank.spec.ts: open bank → People management › Performance chip → breadcrumb and rows → Clear → search "underperforming" → open the result → detail shows signals and follow-ups; reload keeps the view (FR-008)

**Checkpoint**: browsing works on the seed.

---

## Phase 4: User Story 2 — search all questions (P1)

- [x] T020 [P] [US2] Tests in apps/web/src/questionBank/QuestionBankScreen.test.tsx: typing in "Search all questions" requests `q` without the category (FR-007, D-040) and shows `Search: "<words>"`; choosing a chip empties the search; no-match message
- [x] T021 [US2] Implement search in apps/web/src/questionBank/QuestionBankScreen.tsx (URL `q`, replace navigation while typing)

---

## Phase 5: User Story 3 — add a question, saved as a file (P1)

**Goal**: the form writes a valid library file and shows the new question.

**Independent test**: POST a draft and find the file; the form shows inline errors.

- [x] T022 [P] [US3] Tests in apps/server/src/questionBank/questionFile.test.ts: key order and flow/block styles per research R1; empty lists and unset fields omitted; text body with trailing newline; preserved fields and unknown keys appended; every built-in seed question rendered from its loaded values parses back to equal values (SC-003)
- [x] T023 [US3] Implement apps/server/src/questionBank/questionFile.ts (draft + preserved fields → file text; data-model.md QuestionDraft fields mapped to snake_case keys)
- [x] T024 [P] [US3] Tests in apps/server/src/questionBank/fieldErrors.test.ts: issue fields map to form fields per research R3 (follow_ups.2 → followUps, id → title, (file) → form); several issues on one field joined
- [x] T025 [US3] Implement apps/server/src/questionBank/fieldErrors.ts
- [x] T026 [P] [US3] Tests in apps/server/src/questionBank/ids.test.ts and libraryFs.test.ts: id from title or first text line, cut under 60 chars, numeric suffix against loaded ids and existing files (research R4); target outside the library refused; library equal to or inside the built-in folder refused (`read_only`); atomic write leaves no temp file; EACCES → `not_writable`
- [x] T027 [US3] Implement apps/server/src/questionBank/ids.ts and apps/server/src/questionBank/libraryFs.ts (research R5)
- [x] T028 [P] [US3] Tests in apps/server/src/questionBank/questionWriter.test.ts (temp built-in and library roots): create writes `questions/<category>/<subcategory>/<id>.md` with `source: mine` (FR-016), creates missing folders, returns the reloaded question (FR-021); invalid draft → field errors and no file (FR-020); duplicate title gets a suffix and overwrites nothing; no library → `no_library`
- [x] T029 [US3] Implement `create` in apps/server/src/questionBank/questionWriter.ts
- [x] T030 [P] [US3] Route tests in apps/server/src/routes/questionBank.test.ts: POST /api/questions 201 with Location; 400 on a malformed body; 422 `validation_failed` with `fields`; 409 `no_library` (contracts/api.md)
- [x] T031 [US3] Implement POST in apps/server/src/routes/questionBank.ts and wire it in apps/server/src/app.ts
- [x] T032 [P] [US3] Tests in apps/web/src/questionBank/QuestionFormScreen.test.tsx: fields and labels per contracts/ui.md; subcategory options follow the category; levels grouped by track; Save posts the draft (lines → lists, tags split on commas) and navigates to the detail; server field errors shown next to fields with `aria-invalid`, focus on the first invalid field; Cancel goes back; write error keeps values (FR-014, FR-020, FR-023)
- [x] T033 [US3] Implement apps/web/src/questionBank/QuestionFormScreen.tsx and the `/question-bank/new` route in apps/web/src/App.tsx; Add question link on the bank

---

## Phase 6: User Story 4 — edit a question; built-in gets a library copy (P1)

- [x] T034 [P] [US4] Tests in apps/server/src/questionBank/questionWriter.test.ts: update of a library question rewrites in place (FR-017); category change moves the file and removes the old one; unknown keys and rubric/source/starter_code/tests preserved (FR-019, D-047); built-in question → library copy with the same id and `source: built-in`, built-in file byte-identical (FR-018, SC-004, D-042); copy file name suffixed when taken; invalid draft leaves the file unchanged; unknown id → not found
- [x] T035 [US4] Implement `update` in apps/server/src/questionBank/questionWriter.ts
- [x] T036 [P] [US4] Route tests: PUT /api/questions/:id 200, 404, 422 in apps/server/src/routes/questionBank.test.ts
- [x] T037 [US4] Implement PUT in apps/server/src/routes/questionBank.ts
- [x] T038 [P] [US4] Tests in apps/web/src/questionBank/QuestionFormScreen.test.tsx: edit mode prefills every field from the question and PUTs; detail shows "Your copy of a built-in question" for a library copy with source built-in
- [x] T039 [US4] Implement edit mode and the `/question-bank/questions/:id/edit` route
- [x] T040 [US4] E2E e2e/question-edit.spec.ts: add a question with a unique title → detail shows its path → file exists in the library with the front matter; edit a built-in question's follow-ups → detail shows the change and "Your copy" → library file has the same id and `content/` is untouched; an empty text shows an inline error

---

## Phase 7: User Story 5 — hand-made collections (P2)

- [x] T041 [P] [US5] Tests in apps/server/src/questionBank/collectionStore.test.ts: list summaries with counts, kinds, editable/deletable and order (data-model.md CollectionSummary.questionCount, .editable, .deletable, .origin, .path; order rule); create writes `collections/<id>.yaml` (`kind: hand`, empty list) with a unique id (FR-026); add appends known ids once, remove drops, rename keeps id and file (FR-027, data-model.md Collection requests); other keys and comments kept (D-047); import/coach/filter collections → `read_only` (FR-028); built-in hand collection → library copy (FR-029); delete removes only a library hand file (FR-031)
- [x] T042 [US5] Implement apps/server/src/questionBank/collectionStore.ts (data-model.md CollectionSummary.questionCount, .editable, .deletable, .origin, .path and order; data-model.md Collection requests add/remove/rename rules)
- [x] T043 [P] [US5] Route tests: GET/POST /api/collections, PATCH/DELETE /api/collections/:id in apps/server/src/routes/questionBank.test.ts (contracts/api.md)
- [x] T044 [US5] Implement collection routes in apps/server/src/routes/questionBank.ts
- [x] T045 [P] [US5] Tests in apps/web/src/questionBank/CollectionsPanel.test.tsx and QuestionList.test.tsx: cards with name, count, kind; New collection form creates and announces; selecting rows enables "Add to collection" for a chosen hand collection; in a hand collection "Remove from collection", "Rename collection", "Delete collection" (with confirmation); read-only collections offer none of them (FR-024, FR-025, FR-027, FR-028, FR-031, FR-034)
- [x] T046 [US5] Implement collection calls in apps/web/src/questionBank/api.ts, apps/web/src/questionBank/CollectionsPanel.tsx and the selection actions in QuestionList.tsx

---

## Phase 8: User Story 6 — smart "Never practiced" (P2)

- [x] T047 [P] [US6] Tests in apps/server/src/questionBank/practice.test.ts: missing or empty `sessions/` → empty set; `questions` lists unioned; files without the list or with bad YAML ignored (research R6, D-041)
- [x] T048 [US6] Implement apps/server/src/questionBank/practice.ts
- [x] T049 [P] [US6] Tests: GET /api/questions?collection=smart:never-practiced excludes practiced ids (apps/server/src/routes/content.test.ts); GET /api/collections includes Never practiced with count and `editable: false` (apps/server/src/routes/questionBank.test.ts); PATCH on it → 409 (FR-030, D-046)
- [x] T050 [US6] Add the smart-collection resolver to apps/server/src/routes/content.ts and the smart summary to apps/server/src/questionBank/collectionStore.ts; wire in apps/server/src/app.ts
- [x] T051 [US6] E2E e2e/collections.spec.ts: create a uniquely named collection → select two questions → add → open it (breadcrumb, 2 rows) → remove one → rename → file reflects each step; Never practiced lists questions and offers no rename

---

## Phase 9: User Story 7 — delete a library question (P3)

- [x] T052 [P] [US7] Tests in apps/server/src/questionBank/questionWriter.test.ts and routes/questionBank.test.ts: delete removes a library file and reports `restored: null`; a library copy reports `restored: 'built-in'` and the built-in shows again; built-in only → 409 `read_only` (FR-022, D-039)
- [x] T053 [US7] Implement `remove` in apps/server/src/questionBank/questionWriter.ts and DELETE in apps/server/src/routes/questionBank.ts
- [x] T054 [P] [US7] Tests in apps/web/src/questionBank/QuestionDetailScreen.test.tsx: Delete only for library questions, "Revert to built-in" for copies, confirmation then navigation with a status; cancel keeps the file (FR-013, FR-022)
- [x] T055 [US7] Implement delete and revert in apps/web/src/questionBank/QuestionDetailScreen.tsx

---

## Phase 10: User Story 8 — files with problems are visible (P3)

- [x] T056 [P] [US8] Tests in apps/web/src/questionBank/QuestionBankScreen.test.tsx: error issues → "N files have problems" disclosure listing file, field and message; warnings alone or none → no notice (FR-032)
- [x] T057 [US8] Implement the issues notice in apps/web/src/questionBank/QuestionBankScreen.tsx

---

## Phase 11: Polish & cross-cutting

- [x] T058 [P] Add the detail and add-question screens to the axe checks in e2e/a11y.spec.ts (both themes) and a 360 px no-horizontal-scroll check of the bank (SC-006, FR-033)
- [x] T059 [P] Add question bank and question detail captures to e2e/screenshots/capture.screenshot.ts
- [x] T060 [P] Document new components in docs/design-system.md (tabs, chips, table, selection bar) and update docs/architecture.md (write side, `questionBank/` module)
- [x] T061 Run quickstart.md checks; `npm run test:all` green, zero skipped, under 300 s

---

## Dependencies

- Phase 1 → Phase 2 → stories. US1 first (screens and routes); US2 extends US1's screen.
- US3 needs Phase 2 server exports; US4 extends US3's writer and form.
- US5 needs the list (US1); US6 needs US5's collection list; US7 needs US3/US4's writer and US1's
  detail; US8 needs US1's screen.

## Parallel examples

- Phase 2: T003, T005, T007 in parallel.
- US3: T022, T024, T026 in parallel, then T028.
- US5/US6 server tests (T041, T047) in parallel with web tests (T045).

## Implementation strategy

MVP = Phases 1–4 (browse and search). Then writing (US3, US4), collections (US5, US6), then the
P3 stories and polish. Each phase ends green on its affected tests.

## Phase 12: Convergence

- [x] T062 CRITICAL: record in plan.md Complexity Tracking why the factory functions `createQuestionWriter` and `createCollectionStore` (apps/server/src/questionBank/) and the screen components `QuestionBankScreen`, `QuestionForm` (apps/web/src/questionBank/) exceed 30 lines, or split them, per Constitution VIII (contradicts)
- [x] T063 Make a new question's id fall back to the question text when the title has no letters or digits (title "???"), with a test in apps/server/src/questionBank/questionWriter.test.ts, per spec Edge Cases (partial)
