# Implementation Plan: Coding problem expansion

**Branch**: `034-coding-problem-expansion` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

Grow the built-in coding set from 7 runnable problems to about 130: at least 120 new problems in
15 pattern subcategories (nine new, D-531), each with examples, hidden tests, constraints, 3–4
laddered hints, complexity, why it is asked, pitfalls and cited references, all written in our
own words; and backfill the 8 existing coding questions with why, pitfalls and references. Extend
033's neutral signature with `ListNode` and `TreeNode` (D-532) in the shared type module and all
seven harnesses (dynamic harnesses get the parameter types on stdin; Java, C++ and Go get node
classes and generated conversion). Every problem gets a Python reference solution beside the
tests (D-533). The full suite runs those references in real containers, checks file quality and
generated starters, and proves node types in all seven languages; `npm run coding:verify` adds
every starter in every language (D-534).

## Technical Context

**Language/Version**: TypeScript strict (Node ≥ 22.18) for server, shared and scripts; harnesses in Python 3.13, Node 24, Java 25, C++20, Go 1.25, Ruby 3.4 inside 033's images.
**Primary Dependencies**: zod 4 (problem schema), 033's container runner (Podman/Docker). No new dependencies.
**Storage**: Markdown question files in `content/questions/coding/<subcategory>/<id>.md`; `content/taxonomy.yaml`; reference solutions `apps/server/src/coding/reference/<id>.py` (test fixtures).
**Testing**: Vitest unit (types, glue, schema, quality), real-container Vitest (references, node types), existing Playwright journeys unchanged.
**Target Platform**: local developer machine with Podman or Docker.
**Project Type**: web application (`apps/server`, `apps/web`, `packages/shared`).
**Performance Goals**: full suite < 300 s (54.6 s at 033); about 130 extra Python container runs at ~0.65 s each, 5 at a time ≈ 17 s inside the Vitest step, which runs in parallel with E2E.
**Constraints**: no copied problem text or tests; no invented sources; no host toolchains in tests (D-517); zero skips.
**Scale/Scope**: ~120 new Markdown files, ~127 Python reference files, 2 node types × 7 harnesses, 1 script.

## Constitution Check

| Principle | Check | Status |
|-----------|-------|--------|
| I Spec-first | Full chain; D-531 to D-535 and the plan decisions logged | Pass |
| II TDD, fast | Type parsing, checks, names, starters, glue and result normalization are unit-tested first; harness node handling is proven by real-container tests written before the harness changes; quality tests read the bank once; the reference test runs concurrently | Pass |
| III E2E headless | No new screen; the coding and question-bank journeys already cover the screens | Pass |
| IV Files | Problems stay Markdown front matter with schema errors naming file and field; references are fixtures, not a database | Pass |
| V AI | Untouched | Pass |
| VI Suggestions | No inference | Pass |
| VII UI | No UI change beyond new taxonomy chips (data) | Pass |
| VIII Small modules | Node handling in `codingTypes.ts` and `codingNodes.ts`; glue grows per language; harness growth is per language file | Pass (see Complexity Tracking) |
| IX Review | analyze, code review, converge | Pass |

## Design

1. **Types** (`packages/shared/src/codingTypes.ts`): `TypeRef` gains `{ kind: 'node'; node: 'ListNode' | 'TreeNode' }`. `parseType` accepts `ListNode`, `TreeNode`, and a list of them; deeper nesting or a node inside a map is an error naming the allowed forms. `checkValue`: a list node is an `int[]`; a tree node is an array of int or null whose first value is not null. Per-language names: Python `ListNode | None` (`list[ListNode | None]`), TS/JS `ListNode | null` (`(ListNode | null)[]`), Java `ListNode`, C++ `ListNode*`, Go `*ListNode`, Ruby `ListNode`. Defaults: `None`, `null`, `null`, `nullptr`, `nil`, `nil`. Starters for signatures that use a node type start with the language's node definition as a comment (D-536).
2. **Results**: new `nodeResult(value, type)` in shared turns a harness's `null` into `[]` wherever the signature says node, so "no node" compares equal to `[]` in all languages; the runner applies it before comparing and displaying.
3. **Runner config**: the stdin config gains `types: [typeText…]` (parameter types) when the problem has a neutral signature; the Python, Node and Ruby harnesses build nodes from arrays for those parameters. Every harness serializes returned nodes (list → values; tree → level order, trailing nulls trimmed) and fails the test with "The returned list has a cycle or more than 100000 nodes." (or the tree equivalent) instead of looping.
4. **Typed glue**: Java gets `ListNode`/`TreeNode` classes and node cases in `Json.classOf`/`as`/`write`; C++ gets the structs before the solution and `read`/`to_json` overloads; Go gets the types, builders and a normalize case, and its glue reads node parameters through raw `[]int` / `[]*int` and builder calls.
5. **Content**: 9 subcategories in `content/taxonomy.yaml`; ~120 new problem files written from a scratch authoring format by a one-off generator (scratchpad, not committed, as 032) that runs each Python reference over the tests to fill expected values and asserts the hand-written example answers; the committed Markdown and `.py` files are the source of truth.
6. **Quality tests** (`apps/server/src/content/seedCoding.test.ts`, no containers): counts by subcategory, difficulty, level and EM track; each problem's fields (FR-005, FR-006); starters for all 7 languages; a reference file for each problem and none without a problem; no duplicate titles or statements; no problem-site numbers in references.
7. **Real-container tests**: `referenceSolutions.test.ts` (each problem's Python reference passes every test); `nodeTypes.test.ts` (two list and two tree problems: reference and starter in all 7 languages, and a cyclic result per language). The 033 seed matrix keeps its 7 problems by fixture key instead of "all coding questions".
8. **Verify script** (`scripts/coding-verify.ts`, `npm run coding:verify`): every problem × 7 starters against its examples, and every Python reference against all tests, 6 at a time, with a per-problem report and non-zero exit on failure.
9. **Downstream**: selection keeps filtering coding rounds to problems with tests (D-357); EM-level coding practice now has candidates; a seed test proves every loop round and EM level still finds problems.

## Project Structure

### Documentation (this feature)

```text
specs/034-coding-problem-expansion/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/problem-file.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code

```text
packages/shared/src/codingTypes.ts        # node types: parse, check, names, defaults, starters, nodeResult
apps/server/src/coding/runner.ts          # types in config, nodeResult before compare
apps/server/src/coding/glue.ts            # Java/C++/Go node conversion
apps/server/src/coding/harness/*          # node classes, conversion, serialization with cycle cap
apps/server/src/coding/reference/*.py     # NEW: one Python reference per problem
apps/server/src/coding/referenceSolutions.test.ts, nodeTypes.test.ts, nodeSolutions.fixtures.ts  # NEW
apps/server/src/coding/seedProblems.test.ts, seedStarters.test.ts   # keyed to the 7 seed problems
apps/server/src/content/seedCoding.test.ts  # NEW: bank quality
scripts/coding-verify.ts                  # NEW
content/taxonomy.yaml, content/questions/coding/**
```

**Structure Decision**: existing layout; node handling stays inside the coding module and the shared type module.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Harness files grow (node builders and serializers in six harness files) | Each language needs its own node classes and conversion | Encoding trees as arrays only (D-532) |
| Reference solutions as ~127 `.py` fixture files | One small file per problem is reviewable and diffable | One giant fixtures module is unreadable at this size |
