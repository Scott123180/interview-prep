# Tasks: Question bank expansion (research-backed)

**Input**: `specs/032-question-bank-expansion/` (spec, plan, research, data-model, contracts/question-file.md)
**Tests**: TDD (constitution II): test tasks come first in each phase. E2E is headless Playwright.

## Phase 1: Setup

- [x] T001 Record the verified source registry (web sources with addresses and read date 2026-12-31, books by title/author/publisher/year) and the batch YAML format for authoring in the scratchpad generator; nothing committed (research R1, R3)

## Phase 2: Foundational (schema and loader)

- [x] T002 [P] Write failing schema tests in `packages/shared/src/content.test.ts`: `why_asked` optional text, `pitfalls` list default `[]`, `references` list default `[]`; a reference needs `title`; `url` must be http(s); `accessed` must be `YYYY-MM-DD`; `year` integer 1900–2100 (data-model.md Question.why_asked, Question.pitfalls, Question.references, Reference.title, Reference.author, Reference.publisher, Reference.url, Reference.accessed, Reference.year)
- [x] T003 [P] Write failing loader tests in `apps/server/src/content/parse.test.ts`: `why_asked` maps to `whyAsked`, pitfalls and references load, a bad `references.0.url` gives an issue naming the file and `references.0.url`; a file without the keys loads with `pitfalls: []`, `references: []` and no `whyAsked`
- [x] T004 Add `ReferenceSchema` and the three keys to `QuestionFrontMatterSchema` in `packages/shared/src/content.ts` (data-model.md Reference.title, Reference.author, Reference.publisher, Reference.year, Reference.url, Reference.accessed, Question.why_asked, Question.pitfalls, Question.references)
- [x] T005 Add `whyAsked`, `pitfalls`, `references` to `QuestionSchema` and omit them from `QuestionSummarySchema` in `packages/shared/src/contentApi.ts`; map `why_asked` in `toQuestion` in `apps/server/src/content/parse.ts`; strip the three in `toSummary` in `apps/server/src/content/query.ts` with a test in `apps/server/src/content/query.test.ts` (FR-012)

## Phase 3: User Story 2 - Why a question is asked (P1)

**Goal**: detail page and coach show why, pitfalls, references. **Independent test**: open a question with the keys.

- [x] T006 [P] [US2] Write failing screen tests in `apps/web/src/questionBank/QuestionDetailScreen.test.tsx`: "Why interviewers ask this", "Common pitfalls" and "References" sections render when present (reference link opens in a new tab, shows author/publisher, year and "read <date>"); absent when the question has none (FR-011, D-508)
- [x] T007 [P] [US2] Write a failing test in `apps/server/src/coach/context.test.ts`: the question head includes "Why interviewers ask it" and "Common pitfalls" when present, and neither when absent (FR-013)
- [x] T008 [US2] Implement `WhyCard`, the pitfalls card and `ReferencesCard` in `apps/web/src/questionBank/QuestionDetailScreen.tsx` (and a small reference formatter in `apps/web/src/questionBank/format.ts`)
- [x] T009 [US2] Add the two lines to the question head in `apps/server/src/coach/context.ts`

## Phase 4: User Story 3 - Files stay valid and editable (P2)

**Goal**: the writer keeps the new keys. **Independent test**: edit a built-in question with the keys; the copy keeps them.

- [x] T010 [P] [US3] Write failing tests in `apps/server/src/questionBank/questionFile.test.ts`: `renderQuestionFile` writes `why_asked`, `pitfalls`, `references` in the documented order (data-model.md key order) and `keptFromQuestion` carries them; unknown `extra` keys never replace them
- [x] T011 [P] [US3] Write a failing test in `apps/server/src/questionBank/questionWriter.test.ts`: updating a built-in question that has why/pitfalls/references saves a library copy that keeps them (FR-010)
- [x] T012 [US3] Extend `KNOWN_KEYS`, `KeptFields`, `frontMatter` and `keptFromQuestion` in `apps/server/src/questionBank/questionFile.ts`

## Phase 5: User Story 1 - A much larger bank (P1)

**Goal**: ~300 new questions, taxonomy gaps filled, downstream selection still works. **Independent test**: seed tests and the bank page.

- [x] T013 [P] [US1] Write a failing test in `apps/server/src/plan/request.test.ts`: with more questions than `MAX_PROMPT_QUESTIONS`, the catalog includes every category, round-robin in taxonomy order (FR-014, D-510)
- [x] T014 [P] [US1] Update `apps/server/src/content/seed.test.ts` (failing first): FR_024 taxonomy shape gains the eleven subcategories (D-506); at least 50 questions per non-coding category and 4 per subcategory; every level of each track has at least 5 questions in every non-coding category (SC-005); strategy and org-design keep `leadership-strategy` (FR-001, FR-002, FR-007)
- [x] T015 [P] [US1] Write failing `apps/server/src/content/seedQuality.test.ts` reading the bank once: every non-coding built-in question has `whyAsked`, ≥ 3 signals, ≥ 2 pitfalls, ≥ 2 follow-ups, ≥ 1 reference; web references have `accessed`; at least 250 non-coding questions carry references from at least 15 distinct sources; no duplicate normalized text or title; no near-duplicate pair (content-word Jaccard ≥ 0.6); no text equal to an E2E import fixture question (FR-003, FR-004, FR-006, SC-004)
- [x] T016 [US1] Implement the balanced catalog in `apps/server/src/plan/request.ts`
- [x] T017 [US1] Add the eleven subcategories with keywords to `content/taxonomy.yaml`; run `apps/server/src/questionImport/categorize.test.ts` and the story tests to confirm keyword guesses and competency columns behave (FR-005)
- [x] T018 [US1] Backfill `why_asked`, `pitfalls`, `references` on the 33 existing non-coding questions in `content/questions/{behavioral,people-management,open-ended,system-design}/**` (D-509)
- [x] T019 [US1] Author and render the behavioral batch (~80) into `content/questions/behavioral/<sub>/`
- [x] T020 [US1] Author and render the people-management batch (~80) into `content/questions/people-management/<sub>/`
- [x] T021 [US1] Author and render the system-design batch (~70) into `content/questions/system-design/<sub>/`
- [x] T022 [US1] Author and render the open-ended batch (~55) into `content/questions/open-ended/<sub>/`
- [x] T023 [US1] Run the near-duplicate review script (pairs ≥ 0.45) over the whole bank and rewrite or drop flagged pairs; record the method and result in `docs/decisions.md`

## Phase 6: Polish & cross-cutting

- [x] T024 [P] Add a detail-sections check to `e2e/question-bank.spec.ts` (open a researched question; Why, Pitfalls, References visible)
- [x] T025 Fix E2E specs and `e2e/screenshots/screens.ts` that depend on bank size or subcategory lists; confirm `e2e/question-import.spec.ts` counts are unchanged
- [x] T026 Update `specs/002-content-library/contracts/files.md` and `docs/architecture.md` with the three keys
- [ ] T027 Run `npm run test:all` (green, < 300 s, zero skipped)

## Dependencies

Phase 2 blocks everything (content files with the new keys fail validation before T004). US2 and US3 are independent of each other; US1 content (T018–T023) needs T004 and T017. Polish last.

## Parallel examples

T002 ∥ T003; T006 ∥ T007 ∥ T010 ∥ T011 ∥ T013 ∥ T014 ∥ T015.

## Implementation strategy

Schema first, then the screen and writer (small), then content in category batches with the seed tests as the gate after each batch.
