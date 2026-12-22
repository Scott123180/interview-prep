---
description: "Task list for 010-context-inbox"
---

# Tasks: Context inbox

**Input**: Design documents from `specs/010-context-inbox/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: TDD is required by the constitution (II). In every phase the test tasks come first and
must fail before the implementation tasks that follow them. E2E specs are headless Playwright
against the fake provider and the seeded fixture library.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Add `postal-mime` and `unpdf` to `apps/server/package.json` (research R2, D-144)
- [X] T002 [P] Move `findQuote` from `apps/server/src/feedback/quotes.ts` (and its test) to `packages/shared/src/quotes.ts` / `quotes.test.ts`, export it from `packages/shared/src/index.ts`, update `apps/server/src/feedback/` imports (D-139)
- [X] T003 [P] Export `createDebouncedWatcher` (and its types) from `apps/server/src/content/index.ts`
- [X] T004 [P] Add error codes `busy`, `not_pending`, `no_role`, `no_change`, `changed_since`, `already_undone` to `ApiErrorCodes` in `packages/shared/src/api.ts` (and the BankError code type if it is separate)

## Phase 2: Foundational (schemas, timeline, role write path, item files, fake cases)

- [X] T005 [P] Test (shared): `TimelineEventSchema` accepts `via` on every kind and the kinds `applied` and `undone`; rejects `via` over 160 characters, in `packages/shared/src/roles.test.ts` (data-model.md TimelineEvent additions)
- [X] T006 Implement the timeline additions in `packages/shared/src/roles.ts` (data-model.md TimelineEvent additions)
- [X] T007 [P] Test (shared): suggestion kind schemas (each kind's fields and limits), the item file schema (contracts/files.md example parses; bad state, kind, source, status rejected with the field path), `ExtractionAnswerSchema` (nullable fields, union by kind, 30 suggestions max), `AddItemRequestSchema` (paste text 1–200,000 after trim; file with exactly one of text/base64), the snake↔camel key conversion of suggestions, in `packages/shared/src/inbox.test.ts` (data-model.md Suggestion.id, Suggestion.kind, Suggestion.quote, Suggestion.state, Suggestion.change, Suggestion.collection, kind fields; ExtractionAnswer.summary, ExtractionAnswer.role, ExtractionAnswer.suggestions; InboxItem.source, InboxItem.status; Limits)
- [X] T008 Implement `packages/shared/src/inbox.ts` and `packages/shared/src/inboxApi.ts` (INBOX_LIMITS, kinds, states, file schemas, ExtractionAnswerSchema, InboxItem, Suggestion, ChangeView, InboxView, AddItemRequest, ApplyRequest, SetRoleRequest, ImportedRequest, QuestionsPreview) and the import's `PasteRequestSchema`/`PastePreviewSchema` in `packages/shared/src/importApi.ts`; export from `index.ts` (data-model.md Limits; Suggestion.id, Suggestion.kind, Suggestion.quote, Suggestion.state, Suggestion.change, Suggestion.collection and the kind fields of new-role, stage, round, contact, level-name, questions, note; ExtractionAnswer.summary, ExtractionAnswer.role, ExtractionAnswer.suggestions; ChangeLine apply and undo lines; ChangeView.id, ChangeView.at, ChangeView.item, ChangeView.suggestion, ChangeView.role, ChangeView.type, ChangeView.summary; InboxItem.id, InboxItem.title, InboxItem.fileName, InboxItem.received, InboxItem.role, InboxItem.roleQuote, InboxItem.extraction, InboxItem.suggestions, InboxItem.text, InboxItem.file; ChangeView.itemTitle, ChangeView.roleName, ChangeView.undoneAt; InboxView.library, InboxView.folder, InboxView.items, InboxView.issues, InboxView.changes, InboxView.roles, InboxView.extraction; Requests)
- [X] T009 [P] Test (server): role service `applyChange` reads the role from disk, writes the rule's role and appends its events (with `via`), writes nothing for `null`, and propagates the rule's BankError; `create(input, { via })` stores `via` on the `created` event, in `apps/server/src/roles/service.test.ts`
- [X] T010 Implement `applyChange` and `create(input, options)` in `apps/server/src/roles/service.ts`; export the `Change` type from `apps/server/src/roles/index.ts` (D-140)
- [X] T011 [P] Test (server): fake provider `cases` entries answer with the first case whose `when` is in the prompt and fail `crashed` when none matches, in `apps/server/src/ai/fake/provider.test.ts` (D-143)
- [X] T012 Implement `cases` in `apps/server/src/ai/fake/provider.ts`
- [X] T013 [P] Test (server): `readItemText` maps the file to an InboxItem (camelCase suggestions), reports YAML/schema errors as `{ file, field, message }`, says "not an item" without `received`; `renderItemFile` round-trips and omits empty optional keys; `itemId(day, title, taken)` slugs and numbers, in `apps/server/src/inbox/itemFile.test.ts` (data-model.md InboxItem.id, InboxItem.status status rule)
- [X] T014 Implement `apps/server/src/inbox/itemFile.ts` (D-137)

## Phase 3: User Story 1 - Paste an email and apply what it says (P1) MVP

**Goal**: paste → item file; Extract → suggestions with quotes; Apply stage, contact, round,
level name, note through the roles write path; the change log records each.

**Independent test**: one role, paste, scripted extraction, apply stage + contact; check
`role.yaml`, `timeline.jsonl`, `inbox/changes.jsonl`, the item file.

- [X] T015 [P] [US1] Test (server): `extractionRequest` renders the prompt with title, source, today, one line per role and the text; `checkAnswer` keeps suggestions whose quote is found (stored as the exact passage), drops others and counts them, drops questions with missing quotes and empty question lists, ignores an unknown role slug, drops `new-role` when a role matched, numbers ids after existing ones, in `apps/server/src/inbox/extraction.test.ts` (data-model.md ExtractionAnswer checks, Suggestion.id)
- [X] T016 [P] [US1] Test (server): apply rules per kind on a Role: stage (no_change when equal), round (add; set date of same name; no_change when identical), contact (add; fill missing relation/email of same name; no_change), level name, note; each returns events with `via`, the summary sentence and before/after per data-model.md ChangeLine; the edit body overrides fields and is validated with the role form rules, in `apps/server/src/inbox/rules.test.ts` (data-model.md ChangeLine before/after)
- [X] T017 [P] [US1] Test (server): change log reads apply and undo lines, skips and reports bad lines, gives the next id `c<n>`, appends a line (creating the file, keeping a newline), and marks undone changes, in `apps/server/src/inbox/changeLog.test.ts` (data-model.md ChangeLine, ChangeView.undoneAt)
- [X] T018 [US1] Implement `apps/server/src/inbox/extraction.ts` (data-model.md ExtractionAnswer checks), `rules.ts` and `changeLog.ts` (data-model.md ChangeLine before/after, ChangeView.undoneAt) and the prompts `prompts/extraction/inbox-system.md`, `prompts/extraction/inbox-item.md` (contracts/files.md)
- [X] T019 [P] [US1] Test (server): `buildView` orders items newest first, maps changes to ChangeView with item titles and role names, lists roles, in `apps/server/src/inbox/view.test.ts` (data-model.md InboxView)
- [X] T020 [US1] Test (server): the inbox service against a temp library with the fake provider: add paste writes `inbox/<day>-<slug>.md` and calls no AI; extract makes one `extraction` call and stores suggestions, dropped count, AI used and role; an AI failure leaves the file unchanged and throws `ai_failed` 502; a second extract while one runs is `busy`; apply stage/contact/round/level-name/note write the role and timeline (with `via`) and a change line and mark the suggestion applied; apply without a role is `no_role`; apply a non-pending suggestion is `not_pending`; status becomes processed when nothing is pending; no library → `no_library`, in `apps/server/src/inbox/service.test.ts`
- [X] T021 [US1] Implement `apps/server/src/inbox/view.ts`, `service.ts` (list, add paste, extract, apply, dismiss, restore) and `apps/server/src/inbox/index.ts` (plan Key design points)
- [X] T022 [US1] Test (server): routes in-process: GET view, POST items (paste), extract (200 and 502), apply, dismiss, restore, 404 unknown item, 413 body over 2 MB, in `apps/server/src/routes/inbox.test.ts` (contracts/api.md)
- [X] T023 [US1] Implement `apps/server/src/routes/inbox.ts` and wire it in `apps/server/src/app.ts` (`AppDeps.inbox` with an optional watch source and clock)
- [X] T024 [P] [US1] Test (web): suggestion sentences per kind, source labels, privacy line text, in `apps/web/src/inbox/format.test.ts`
- [X] T025 [US1] Test (web): Inbox screen: no library notice; Add posts the pasted text and shows the item; Extract shows progress then suggestions with quotes and the dropped note; Apply calls the API and shows "Applied" with Undo and a status message; failure shows the message with Try again; role-dependent suggestions without a role are disabled with the hint, in `apps/web/src/inbox/InboxScreen.test.tsx`
- [X] T026 [US1] Implement `apps/web/src/inbox/` (`index.ts`, `api.ts`, `format.ts`, `InboxScreen.tsx`, `AddPanel.tsx`, `ItemCard.tsx`, `SuggestionRow.tsx`, `fixtures.ts`), the `/inbox` route in `apps/web/src/App.tsx`, Inbox built in `apps/web/src/shell/destinations.ts` (milestone null) and styles in `apps/web/src/styles/base.css` (contracts/ui.md)
- [X] T027 [US1] Test then implement timeline sentences for `applied`, `undone` and `via` in `apps/web/src/roles/format.test.ts` / `format.ts` (FR-027)

## Phase 4: User Story 2 - Undo an applied change (P1)

- [X] T028 [P] [US2] Test (server): undo rules: stage reverts when equal to after, else `changed_since`; round/contact replaced by before or removed when equal to after, else `changed_since`; level name reverts; note appends `undone` only; each appends an `undone` event with "Undid: <summary>", in `apps/server/src/inbox/rules.test.ts`
- [X] T029 [US2] Test (server): service undo appends an undo line, sets the suggestion back to pending and the item status to new; undoing twice is `already_undone`; a deleted role answers 404; a created role is archived, in `apps/server/src/inbox/service.test.ts`; route `POST /api/inbox/changes/:change/undo` in `apps/server/src/routes/inbox.test.ts`
- [X] T030 [US2] Implement undo in `apps/server/src/inbox/rules.ts`, `service.ts`, `apps/server/src/routes/inbox.ts` (D-146)
- [X] T031 [US2] Test then implement the Recent changes panel (Undo, Undone, refusal message) and the Undo button on applied suggestions, in `apps/web/src/inbox/InboxScreen.test.tsx` / `ChangesPanel.tsx`, `SuggestionRow.tsx`

## Phase 5: User Story 3 - Create a role from a job description (P1)

- [X] T032 [P] [US3] Test (server): apply `new-role` creates the role through `roles.create` with company, title, track, level name and (when `jobDescription` is true) the item text as job description, stage researching, `via` on `created`; sets the item's role; the change line has `after: { slug }`; an edit body changes the title; set role (`PUT …/role`) accepts a library slug or null and refuses an unknown one, in `apps/server/src/inbox/service.test.ts` and `apps/server/src/routes/inbox.test.ts` (data-model.md Suggestion new-role fields)
- [X] T033 [US3] Implement new-role apply and set role in `apps/server/src/inbox/service.ts` and `apps/server/src/routes/inbox.ts`
- [X] T034 [P] [US3] Test (web): edit form state per kind (fields from the suggestion, validation messages, edit body) in `apps/web/src/inbox/editForm.test.ts`
- [X] T035 [US3] Test then implement Edit (inline form, Apply/Create role, Cancel, field errors), "Create role", and the "About" select in `apps/web/src/inbox/InboxScreen.test.tsx`, `editForm.ts`, `SuggestionEdit.tsx`, `ItemCard.tsx`

## Phase 6: User Story 4 - Pull questions out of pasted text (P1)

- [X] T036 [P] [US4] Test (server): `previewEntries(label, entries)` gives rows like a file import (location "question N", AI category used when in the taxonomy, keyword guess otherwise, duplicates, errors), in `apps/server/src/questionImport/preview.test.ts`
- [X] T037 [P] [US4] Test (server): `extractQuestions` renders `extraction/questions-text` with the taxonomy and text, makes one `extraction` call, keeps questions whose quote is found and counts the rest; importer `previewPasted` returns preview + dropped + AI used; AI failure → `ai_failed`, in `apps/server/src/questionImport/pasted.test.ts`, and route `POST /api/import/paste` (200, 422 empty, 502) in `apps/server/src/routes/import.test.ts`
- [X] T038 [US4] Implement `previewEntries` in `apps/server/src/questionImport/preview.ts`, `pasted.ts`, `importer.ts` (`previewRecords`, `previewPasted`; `ai` dependency), prompts `prompts/extraction/questions-system.md`, `questions-text.md`, the route in `apps/server/src/routes/import.ts` (D-145)
- [X] T039 [US4] Test (server): inbox questions preview (`GET …/preview`: source = item title, rows from the stored questions; 409 for a non-questions suggestion) and `imported` (state imported, collection stored), in `apps/server/src/inbox/service.test.ts` / `apps/server/src/routes/inbox.test.ts`; implement in `service.ts` and `routes/inbox.ts`
- [X] T040 [US4] Test (web): Import paste box (Find questions disabled when empty, posts text, opens review with "Found N questions in pasted text." and the left-out note, failure message stays on step 1, privacy line), and `?inbox=&suggestion=` opening at the review step and posting `imported` after the import, in `apps/web/src/questionImport/ImportScreen.test.tsx`
- [X] T041 [US4] Implement the paste box in `apps/web/src/questionImport/ChooseSourceStep.tsx`, the flow in `ImportScreen.tsx`, client calls in `api.ts`, review summary for pasted text, and the inbox "Review N questions" link in `apps/web/src/inbox/SuggestionRow.tsx` (D-055 replaced)

## Phase 7: User Story 5 - Drop files and use the watched folder (P2)

- [X] T042 [P] [US5] Test (server): `textOfFile` for `.txt`, `.md`, `.eml` (headers + plain body; HTML-only body to text; subject as title), `.pdf` (generated one-page PDF → text; no text → refused), unsupported type and size over 1 MB refused, in `apps/server/src/inbox/fileText.test.ts` (data-model.md Limits)
- [X] T043 [US5] Implement `apps/server/src/inbox/fileText.ts` (data-model.md Limits textChars and fileBytes)
- [X] T044 [P] [US5] Test (server): `scan` lists items through the stat cache, adopts a `.txt`/`.eml` saved in `inbox/` as a `watch` item and moves the original to `inbox/done/` (numbered on collision), leaves hidden files, folders and `changes.jsonl` alone, reports unsupported files and invalid item files without touching them, in `apps/server/src/inbox/scan.test.ts`
- [X] T045 [US5] Implement `apps/server/src/inbox/scan.ts`; service list runs `scan`; service add file (`drop`, text or base64 PDF); the watcher (injected `WatchSource`) triggers a scan when it settles and follows the library folder, tested in `apps/server/src/inbox/service.test.ts`; real source in `apps/server/src/inbox/watch.ts`, passed from `apps/server/src/index.ts`
- [X] T046 [US5] Test then implement the drop zone and file chooser (reads text, base64 for `.pdf`, refusal messages) and the refresh on focus / every 10 s in `apps/web/src/inbox/InboxScreen.test.tsx`, `AddPanel.tsx`, `InboxScreen.tsx`

## Phase 8: User Story 6 - Edit, dismiss and finish items (P2)

- [X] T047 [US6] Test (server): dismiss item / restore (status dismissed ↔ computed), dismissed items keep suggestions; `PUT …/dismissed` route, in `apps/server/src/inbox/service.test.ts` / `routes/inbox.test.ts`; implement
- [X] T048 [US6] Test then implement the Done region (processed and dismissed items, Restore), Dismiss/Restore on suggestions and "Dismiss item" in `apps/web/src/inbox/InboxScreen.test.tsx`, `InboxScreen.tsx`, `ItemCard.tsx`

## Phase 9: User Story 7 - Extraction fails or answers badly (P2)

- [X] T049 [US7] Test (server): re-extract keeps applied, dismissed and imported suggestions, replaces pending ones, keeps the item's role; failure kinds (missing, signed out, timeout, invalid output) each leave the file byte-identical, in `apps/server/src/inbox/service.test.ts`; implement the merge in `service.ts`
- [X] T050 [US7] Test then implement "Extract again" with the inline confirmation in `apps/web/src/inbox/InboxScreen.test.tsx`, `ItemCard.tsx`

## Phase 10: Polish and cross-cutting

- [X] T051 [P] Fixtures: `e2e/fixtures/library/roles/larkspur-systems-engineering-manager/`, `e2e/fixtures/library/inbox/` (three items + `changes.jsonl`), the extraction `cases` and questions answer in `e2e/fixtures/ai-script.yaml`; test that the fixture items load with no issues in `apps/server/src/inbox/fixtures.test.ts` (contracts/files.md Fixtures)
- [X] T052 E2E (headless): `e2e/inbox.spec.ts` with three journeys: email → extract → apply stage and contact → role timeline shows them → undo; job description → Create role → role page; Import paste → review step → import; axe check on the Inbox
- [X] T053 [P] Gate screenshots: the Inbox (nav capture) shows the fixture items; add the Import paste box sub-screen in `e2e/screenshots/capture.screenshot.ts`
- [X] T054 [P] Docs: inbox module paragraph in `docs/architecture.md`; decisions for anything new in `docs/decisions.md`
- [X] T055 Run `npm run test:all` (green, zero skipped, under 300 s)

## Dependencies

- Phase 1 → Phase 2 → US1 (MVP). US2, US3, US4 depend on US1's service and screen; US5–US7 depend
  on US1. US4's server part (T036–T038) only depends on Phase 2.
- Within each phase, test tasks precede their implementation tasks.

## Parallel examples

- Phase 2: T005, T007, T009, T011, T013 together (different files).
- US1: T015, T016, T017, T019 together, then T018/T021.
- US4: T036 and T037 together.

## Implementation strategy

MVP is US1 (paste, extract, apply, change log). Then Undo (US2) and new roles (US3) complete the
P1 inbox; questions (US4) complete import; drop/watch, dismiss and failure polish follow.

## Phase 11: Convergence

- [X] T056 Show one primary action per state on the Inbox: Add is primary only when nothing is waiting, otherwise only the first waiting item's Extract suggestions (or its first Apply / Create role) is primary, tested in `apps/web/src/inbox/InboxScreen.test.tsx`, in `AddPanel.tsx`, `ItemCard.tsx`, `SuggestionRow.tsx` per FR-028 (partial)
- [X] T057 Keep the "About" select within the card at 360 px (max-width 100%) in `apps/web/src/styles/base.css` per FR-028 (partial)
- [X] T058 Document `GET /api/import/paste` (the extraction setting for the paste box's privacy line, D-148) in `specs/010-context-inbox/contracts/api.md` per plan: contracts (unrequested)
