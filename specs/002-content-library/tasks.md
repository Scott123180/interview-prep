---
description: "Task list for 002-content-library"
---

# Tasks: Content library

**Input**: Design documents from `specs/002-content-library/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, contracts/files.md

**Tests**: Required (constitution II, TDD). In every phase the test tasks come first and must
fail before the implementation task that follows them. Run only affected tests while working
(`npm run test:related -- <files>`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1–US5 from spec.md

---

## Phase 1: Setup

- [x] T001 Add dependencies: `gray-matter` (apps/server) and `chokidar` (apps/server); confirm `zod` in packages/shared; files apps/server/package.json, package-lock.json
- [x] T002 [P] Create the module skeleton apps/server/src/content/index.ts (empty public exports) and fixture helpers apps/server/src/content/testing.ts (`writeTree(root, { 'path': 'text' })`, `questionMd(frontMatter, body)`), reusing `useTempDir` from apps/server/src/test-helpers.ts

---

## Phase 2: Foundational (schemas and parsing shared by every story)

- [x] T003 [P] Tests for file schemas in packages/shared/src/content.test.ts: id rules (data-model.md Ids: entity id, level id), question front matter defaults and enums (data-model.md Question.tracks, Question.levels, Question.difficulty, Question.source, Question.tags/followUps/signals, Question.starterCode, Question.tests), taxonomy (data-model.md Taxonomy), scale (data-model.md Scale: level ids unique across tracks), rubric (data-model.md Rubric.categories ≥1, Rubric.dimensions ≥1), persona (data-model.md Persona.kind, Persona.pushback default), collection (data-model.md Collection.questions and Collection.filter: exactly one; Collection.kind default; Collection.id), Taxonomy ids (data-model.md Taxonomy.categories), Question.id (data-model.md Question.id), unknown keys ignored (D-030)
- [x] T004 Implement the file schemas in packages/shared/src/content.ts and export from packages/shared/src/index.ts
- [x] T005 [P] Tests for API schemas in packages/shared/src/contentApi.test.ts: QuestionQuery enums (data-model.md QuestionFilter/QuestionQuery), LoadIssue (data-model.md LoadIssue.field, LoadIssue.severity), Question/QuestionSummary, TaxonomyWithCounts
- [x] T006 Implement API schemas in packages/shared/src/contentApi.ts and export from packages/shared/src/index.ts
- [x] T007 [P] Tests in apps/server/src/content/issues.test.ts: zod issues map to LoadIssue with dotted field paths and `(file)` for root issues; all issues of a file reported
- [x] T008 Implement apps/server/src/content/issues.ts producing data-model.md LoadIssue.file (absolute), LoadIssue.origin, LoadIssue.field, LoadIssue.severity
- [x] T009 [P] Tests in apps/server/src/content/parse.test.ts: question Markdown → Question (title per data-model.md Question.title, id from file name per data-model.md Ids, text non-empty per data-model.md Question.text, snake_case → camelCase), missing front matter, invalid YAML, non-mapping front matter, YAML files (taxonomy, scale, rubric, collection), persona Markdown
- [x] T010 Implement apps/server/src/content/parse.ts (gray-matter with the `yaml` engine, research R1)
- [x] T011 [P] Tests in apps/server/src/content/files.test.ts: finds questions at any depth, `.md` only; collections/rubrics `.yaml|.yml` direct children; personas `.md`; skips hidden files and folders; missing root → empty; vanished file skipped; unreadable file → issue
- [x] T012 Implement apps/server/src/content/files.ts

**Checkpoint**: every file type parses to a typed record or a list of issues.

---

## Phase 3: User Story 1 — built-in starter content (P1) MVP

**Goal**: an empty library still yields the taxonomy, the scale and ≥ 40 questions.

**Independent test**: build a snapshot from `content/` and an empty temp library.

- [x] T013 [P] [US1] Tests in apps/server/src/content/snapshot.test.ts: snapshot from a fixture built-in root with an absent library (taxonomy, scale, questions in standard order per data-model.md ContentSnapshot, no issues); source defaults `built-in` (data-model.md Question.source); question path and file (data-model.md Question.path, Question.file); rebuilding twice gives equal results (FR-016)
- [x] T014 [US1] Implement apps/server/src/content/snapshot.ts (`buildSnapshot({ builtInDir, libraryDir })`) for a single root plus apps/server/src/content/references.ts checks of data-model.md Question.category, Question.subcategory and Question.levels
- [x] T015 [P] [US1] Seed content tests in apps/server/src/content/seed.test.ts: the repo `content/` loads with zero issues; ≥ 40 questions; five categories with the subcategories of FR-024 including `deep-dive` (D-022); every subcategory has ≥ 1 question; every category ≥ 4; ≥ 10 questions per track; every question has ≥ 2 signals and ≥ 2 follow-ups; scale levels per FR-025
- [x] T016 [US1] Write content/taxonomy.yaml and content/scale.yaml
- [x] T017 [P] [US1] Write behavioral and open-ended seed questions in content/questions/behavioral/** and content/questions/open-ended/** (9 + 5)
- [x] T018 [P] [US1] Write people-management seed questions in content/questions/people-management/** (9)
- [x] T019 [P] [US1] Write system-design seed questions in content/questions/system-design/** (10, including 2 deep-dive)
- [x] T020 [P] [US1] Write coding seed questions in content/questions/coding/** (8)

**Checkpoint**: seed test green.

---

## Phase 4: User Story 2 — library questions and taxonomy merge (P1)

**Goal**: library files join and override built-in ones; library taxonomy extends the built-in one.

**Independent test**: temp built-in + temp library roots, build a snapshot.

- [x] T021 [P] [US2] Tests in apps/server/src/content/merge.test.ts: merge by id (library wins), duplicate id within one root → error on the later file naming the earlier (FR-011); taxonomy merge by id with library names winning and new entries appended (D-029); scale replaced whole when the library scale is valid
- [x] T022 [US2] Implement apps/server/src/content/merge.ts
- [x] T023 [US2] Extend snapshot tests in apps/server/src/content/snapshot.test.ts for two roots: library question listed with origin `library` and source `mine` (data-model.md Question.origin, Question.source); override replaces built-in; library taxonomy adds a category used by a library question; id from file name
- [x] T024 [US2] Extend apps/server/src/content/snapshot.ts to load and merge both roots

---

## Phase 5: User Story 3 — issues by file and field (P1)

**Goal**: every mistake is reported with file and field; valid files still load.

**Independent test**: a fixture library with one valid and several broken files.

- [x] T025 [P] [US3] Tests in apps/server/src/content/references.test.ts: unknown category lists known ones; unknown subcategory; unknown level (`levels.N`); unknown rubric (data-model.md Question.rubric); data-model.md Rubric.categories and Rubric.dimensions expectations and expectation levels; collection unknown ids → warning, collection kept without them; collection filter values checked
- [x] T026 [US3] Complete apps/server/src/content/references.ts (rubrics, collections, warnings)
- [x] T027 [US3] Extend snapshot tests in apps/server/src/content/snapshot.test.ts: invalid library override keeps the built-in question; invalid library taxonomy or scale → issue and built-in used; broken YAML file reported while others load; issues sorted by file then field; rubrics, personas and collections loaded into the snapshot
- [x] T028 [US3] Extend apps/server/src/content/snapshot.ts with rubrics, personas, collections and the issue ordering

---

## Phase 6: User Story 4 — read-only access for the question bank (P2)

**Goal**: list with filters and search, get by id, taxonomy with counts, scale, issues.

**Independent test**: API routes over a fixture library via `app.request`.

- [x] T029 [P] [US4] Tests in apps/server/src/content/query.test.ts: each filter (data-model.md QuestionFilter: category, subcategory, track, level incl. empty-levels rule D-026, tag, difficulty, source), search requires every word in title/text/tags case-insensitively, collection ids and saved filters, standard order, taxonomy counts sum to total
- [x] T030 [US4] Implement apps/server/src/content/query.ts
- [x] T031 [P] [US4] Tests in apps/server/src/content/library.test.ts: `createContentLibrary` exposes list/get/taxonomy/scale/issues over the current snapshot; `reload()` picks up file edits; reload single-flight (a reload during a build causes exactly one more build); failed build keeps the previous snapshot
- [x] T032 [US4] Implement apps/server/src/content/library.ts and export the public interface from apps/server/src/content/index.ts
- [x] T033 [P] [US4] Route tests in apps/server/src/routes/content.test.ts per contracts/api.md: list with filters, invalid enum → 400 naming the parameter, unknown collection → 400, get by id, 404, taxonomy with counts, scale, issues
- [x] T034 [US4] Implement apps/server/src/routes/content.ts; wire `content` into createApp in apps/server/src/app.ts; update apps/server/src/routes/health.test.ts and apps/server/src/routes/library.test.ts to pass a content library
- [x] T035 [US4] Startup wiring in apps/server/src/index.ts and apps/server/src/library/currentLibrary.ts (library dir from the app config; reuse in apps/server/src/routes/library.ts); test in apps/server/src/library/currentLibrary.test.ts
- [x] T036 [P] [US4] Headless Playwright API smoke e2e/content-api.spec.ts: through the web origin, taxonomy has 5 categories and the question list has ≥ 40 questions

---

## Phase 7: User Story 5 — live reload (P2)

**Goal**: file edits and library changes appear without a restart.

**Independent test**: fake watch source + fake timers; one real chokidar test.

- [x] T037 [P] [US5] Tests in apps/server/src/content/watcher.test.ts with a fake WatchSource and `vi.useFakeTimers()`: a burst of events within 200 ms → one reload; events after the quiet period → another; `close()` stops watching and cancels a pending timer; re-watching new paths closes the old watch
- [x] T038 [US5] Implement apps/server/src/content/watcher.ts and `chokidarWatchSource` (ignore dot paths, `ignoreInitial`)
- [x] T039 [US5] Tests in apps/server/src/content/library.test.ts: `start()` watches existing roots; a watch event triggers reload; `setLibraryDir()` reloads from the new folder and watches it instead of the old; one real chokidar test writing a file in a temp library and waiting (vi.waitFor, no sleep) for it to appear
- [x] T040 [US5] Extend apps/server/src/content/library.ts with start/close/setLibraryDir and the watcher
- [x] T041 [US5] Test in apps/server/src/routes/library.test.ts that a successful PUT calls `setLibraryDir` with the resolved path; implement in apps/server/src/routes/library.ts

---

## Phase 8: Polish

- [x] T042 [P] Update docs/architecture.md (rubrics YAML, personas Markdown, content module) and README.md (content files, where to add questions)
- [x] T043 Manual quickstart check including the 1,000-file timing (SC-003), record the result in specs/002-content-library/quickstart.md
- [x] T044 Run `npm run test:all`: green, zero skipped, under 300 s

---

## Dependencies

- Phase 1 → Phase 2 → US1 → US2 → US3 (snapshot.ts grows in each) → US4 → US5.
- Seed-writing tasks T016–T020 depend only on T004 schemas and can run in parallel with T021+.
- US4 query (T029–T030) only needs the snapshot type from US1.

## Parallel examples

- Phase 2: T003, T005, T007, T009, T011 (separate test files).
- US1: T017, T018, T019, T020 (separate seed folders).

## Implementation strategy

MVP = Phases 1–3 (seed content loads). Then US2 and US3 complete the loading rules, US4 exposes
them, US5 keeps them live. Each phase ends with its tests green via `npm run test:related`.

---

## Phase 9: Convergence

- [x] T045 Report a content folder that cannot be listed (for example permission denied on `questions/`) as an issue naming the folder, and keep loading the rest, in apps/server/src/content/files.ts with a test in apps/server/src/content/files.test.ts per FR-010 / US3 (partial)
- [x] T046 Extract the single-flight reload from `createContentLibrary` into a small helper so every function stays within 30 lines, in apps/server/src/content/library.ts per Constitution VIII (contradicts)
