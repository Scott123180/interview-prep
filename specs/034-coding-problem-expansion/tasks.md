# Tasks: Coding problem expansion

**Input**: specs/034-coding-problem-expansion/ (plan.md, spec.md, research.md, data-model.md, contracts/problem-file.md)
**Tests**: TDD per constitution II; test tasks come first in each phase. No new screen, so no new E2E spec; existing headless journeys must stay green.

## Phase 1: Setup

- [x] T001 Add the nine coding subcategories with keywords (D-531) to content/taxonomy.yaml and update the expected taxonomy shape in apps/server/src/content/seed.test.ts
- [x] T002 Create the scratch authoring generator (scratchpad, not committed): reads batch YAML/Python problem specs, runs each Python reference over its tests to fill expected values, asserts hand-written example answers, writes content/questions/coding/<sub>/<id>.md and apps/server/src/coding/reference/<id>.py (data-model.md Coding question file, Reference solution)

## Phase 2: Foundational (node types, blocks US1 and US2)

- [x] T003 [P] Write failing unit tests for node types in packages/shared/src/codingTypes.test.ts: parse `ListNode`, `TreeNode`, `ListNode[]`; reject `ListNode[][]` and `map<string, TreeNode>`; checkValue for list (int[]) and tree (int|null, root not null) per data-model.md Neutral types; typeName, languageSignature, defaultValue and starterCode (node definition comment) for all seven languages; `nodeResult` null → []
- [x] T004 Implement node types in packages/shared/src/codingTypes.ts to pass T003
- [x] T005 [P] Write failing glue tests in apps/server/src/coding/glue.test.ts for Java, C++ and Go node parameters (`ListNode`, `TreeNode[]`)
- [x] T006 Implement node conversion in apps/server/src/coding/glue.ts to pass T005
- [x] T007 Send parameter types (data-model.md Runner stdin config.types) and apply `nodeResult` before comparing in apps/server/src/coding/runner.ts; cover the config in apps/server/src/coding/runner.test.ts

## Phase 3: User Story 2 — Linked lists and trees as real structures (P1)

**Goal**: ListNode/TreeNode work in all seven languages. **Independent test**: nodeTypes.test.ts green.

- [x] T008 [US2] Write failing real-container tests in apps/server/src/coding/nodeTypes.test.ts: two list problems and two tree problems, reference solution and starter in all seven languages (fixtures in apps/server/src/coding/nodeSolutions.fixtures.ts), and a cyclic list result failing with the cycle message in every language
- [x] T009 [P] [US2] Python node classes, input building and output serialization with cap in apps/server/src/coding/harness/harness.py
- [x] T010 [P] [US2] TypeScript/JavaScript node classes on globalThis, building and serialization in apps/server/src/coding/harness/harness.mjs
- [x] T011 [P] [US2] Ruby node classes, building and serialization in apps/server/src/coding/harness/harness.rb
- [x] T012 [P] [US2] Java ListNode/TreeNode classes and Json.classOf/as/write node cases in apps/server/src/coding/harness/Harness.java
- [x] T013 [P] [US2] C++ structs and read/to_json overloads in apps/server/src/coding/harness/harness.hpp
- [x] T014 [P] [US2] Go types, builders and normalize case in apps/server/src/coding/harness/harness.go
- [x] T015 [US2] Author the four node-type problems (reverse list, merge sorted lists, max depth, level order) in content/questions/coding/{linked-lists,trees}/ with Python references

## Phase 4: User Story 1 — Practice across every pattern (P1)

**Goal**: ≥ 120 new problems with tests in 15 subcategories. **Independent test**: seedCoding.test.ts and referenceSolutions.test.ts green.

- [x] T016 [US1] Write failing quality tests in apps/server/src/content/seedCoding.test.ts: ≥ 127 problems with tests, ≥ 4 per subcategory except concurrency, ≥ 25 per difficulty, ≥ 40 per IC level, D-535 levels, data-model.md Coding question file rules (examples, hidden ≥ 6, constraints, hints 3–4, complexity), starters for all seven languages, a reference file per problem and no orphan reference, unique titles and statements
- [x] T017 [US1] Write failing real-container test apps/server/src/coding/referenceSolutions.test.ts: every problem's Python reference passes every example and hidden test
- [x] T018 [US1] Key the 033 seed matrix to its seven problems in apps/server/src/coding/seedProblems.test.ts and apps/server/src/coding/seedStarters.test.ts (drop the 6–8 count)
- [x] T019 [P] [US1] Author arrays & strings, two pointers & sliding window, stacks & queues, binary search problems (content/questions/coding/…, apps/server/src/coding/reference/)
- [x] T020 [P] [US1] Author intervals, heaps, linked lists and trees problems
- [x] T021 [P] [US1] Author graphs, backtracking and greedy problems
- [x] T022 [P] [US1] Author DP, bits & math and data structure design problems (D-537)
- [x] T023 [US1] Write Python references for the seven 033 seed problems in apps/server/src/coding/reference/

## Phase 5: User Story 3 — Why a problem is asked (P2)

- [x] T024 [US3] Add to seedCoding.test.ts: every coding question has why_asked, ≥ 3 signals, ≥ 2 pitfalls, ≥ 2 follow-ups, ≥ 1 reference; web references with accessed date; books with author; no problem-site numbers
- [x] T025 [US3] Backfill why_asked, pitfalls and references on the eight existing coding questions in content/questions/coding/**

## Phase 6: User Story 4 — Lighter EM problems (P2)

- [x] T026 [US4] Add to seedCoding.test.ts: ≥ 20 EM-track problems at em and senior_em, all easy or medium, none at director or sr_director; and a practice selection test that a coding setup at level `em` plans a problem with tests in apps/server/src/practice/selection.test.ts

## Phase 7: User Story 5 — Problems are checked (P2)

- [x] T027 [US5] Write failing tests for the verify report logic in scripts/lib/coding-verify-lib.test.ts (argument parsing, per-problem line, exit code)
- [x] T028 [US5] Implement scripts/lib/coding-verify-lib.ts and scripts/coding-verify.ts and add `coding:verify` to package.json
- [x] T029 [US5] Run `npm run coding:verify` and record the result in docs/decisions.md

## Phase 8: Polish

- [x] T030 Update docs/architecture.md (feature 034 as built) and README if it lists commands
- [x] T031 Run `npm run test:all`; record duration; fix any slowness

## Dependencies

- T001 before content tasks; T003–T007 before T008–T015; T008 before T009–T014; T016–T018 before T019–T023.
- US3 and US4 tests (T024, T026) are added before their content is finished (T025 and authoring).

## Parallel opportunities

- T009–T014 (one harness file each); T019–T022 (separate folders); T003 and T005.

## Implementation strategy

MVP: Phase 2 + US2 (node types proven), then US1 content in batches with references verified per batch.
