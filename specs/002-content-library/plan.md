# Implementation Plan: Content library

**Branch**: `002-content-library` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Define zod schemas for the six content file types in `packages/shared`, and build a server
module `apps/server/src/content/` that reads the built-in `content/` folder and the user's
library folder, validates every file (issues name file and field), merges the two roots by id,
checks references, and keeps an immutable in-memory snapshot that is rebuilt from the files on
any change (debounced watcher with an injected watch source and timers). Expose the snapshot
through a small `ContentLibrary` interface and four read-only API routes. Ship the seed content:
`taxonomy.yaml`, `scale.yaml` and 41 original questions.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+ (25 on the dev machine), ESM

**Primary Dependencies**: zod 4.6, yaml 2.9 (existing); gray-matter 4.0 (front matter, with the
`yaml` package as its engine); chokidar 5 (file watching, behind an interface)

**Storage**: Markdown and YAML files in two roots (built-in `content/`, the library folder); an
in-memory snapshot only

**Testing**: Vitest (server and shared projects, node), fixture folders built in temp dirs per
test; one real file-watch test; one headless Playwright API smoke spec

**Target Platform**: local machine; server on 127.0.0.1

**Project Type**: web application (npm workspaces); this feature is server + shared only

**Performance Goals**: 1,000 question files load in under 2 s; a saved edit visible within 1 s
(200 ms debounce + rebuild)

**Constraints**: no database; index always rebuildable from files; tests never sleep (injected
timers and watch source)

**Scale/Scope**: 6 schemas, 4 routes, ~43 seed files, ~60 tests

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | Spec, clarify (D-022–D-026), plan, tasks before code | Pass |
| II. TDD, targeted, fast | Tests first per task; watcher tested with fake source and fake timers, no sleeps; temp-dir fixtures in parallel | Pass |
| III. Headless E2E | No new screen; one headless API smoke spec proves the real server loads seed content | Pass |
| IV. Files are truth | All content is Markdown/YAML; every file validated with zod; issues name file and field; snapshot rebuilt from files only | Pass |
| V. AI behind interfaces | No AI in this feature | Pass (n/a) |
| VI. Suggestions, not silent changes | No inferences; invalid files are reported, never dropped silently | Pass |
| VII. Simple, accessible UI | No UI | Pass (n/a) |
| VIII. Small, modular, typed | `content/` exposes `index.ts` only; routes import that, not internals; functions ≤ 30 lines | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/002-content-library/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md  contracts/files.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
content/                           built-in seed content (new)
├── taxonomy.yaml  scale.yaml
└── questions/<category>/<subcategory>/<slug>.md   41 questions
packages/shared/src/
├── content.ts                     zod file schemas: question front matter, taxonomy, scale,
│                                  rubric, persona, collection; id rules
├── contentApi.ts                  API types: Question, QuestionSummary, QuestionQuery,
│                                  TaxonomyWithCounts, LoadIssue, list/issue responses
└── index.ts                       re-exports
apps/server/src/content/
├── index.ts                       public interface: createContentLibrary, ContentLibrary,
│                                  chokidarWatchSource, types
├── files.ts                       find content files in a root (skips hidden), read text
├── parse.ts                       text → typed record or issues, per file type
├── issues.ts                      zod error → LoadIssue[] (file, origin, field, message)
├── merge.ts                       dedupe per root, merge by id, merge taxonomy
├── references.ts                  check question/rubric/collection references
├── snapshot.ts                    buildSnapshot(roots) → ContentSnapshot
├── query.ts                       filter, search, sort, counts
├── watcher.ts                     debounced watcher over an injected WatchSource and timers
└── library.ts                     createContentLibrary: holds snapshot, reload, setLibraryDir
apps/server/src/library/currentLibrary.ts   library dir from the app config (shared by startup
                                   and the settings route)
apps/server/src/routes/content.ts  GET /questions, /questions/:id, /taxonomy, /scale,
                                   /content/issues
apps/server/src/app.ts             createApp({ env, homeDir, content })
apps/server/src/index.ts           build content library, start watching, then serve
e2e/content-api.spec.ts            headless API smoke through the web origin
```

Tests sit next to code as `*.test.ts`; fixture builders in `apps/server/src/content/testing.ts`.

**Structure Decision**: the architecture's layout. `content/` at the repo root as the
architecture says. The `content/` server module is a feature module with one public `index.ts`.

## Key design points

- **Snapshot, not mutation.** `buildSnapshot({ builtInDir, libraryDir })` is a pure function of
  the files. `ContentLibrary` holds the current snapshot and swaps it only after a build
  finishes (FR-016, FR-018). Readers never see a half-built index.
- **Pipeline order.** Parse both roots → taxonomy (merge) and scale (replace) → rubrics (refs to
  taxonomy and scale) → personas → questions (refs to taxonomy, scale, rubrics) → collections
  (refs to questions, filter values). References are checked per root before the id merge, so an
  invalid library override leaves the built-in entry in place.
- **Reload single-flight.** One build at a time; a reload requested during a build schedules
  exactly one more build after it.
- **Watcher.** `WatchSource` = `(paths, onEvent) → { close }`; `Timers` = `{ setTimeout,
  clearTimeout }`. The debounced watcher coalesces events for 200 ms then calls `reload`. Tests
  use a fake source and `vi.useFakeTimers()`; one test uses chokidar on a temp dir.
- **Library changes.** `PUT /api/settings/library` calls `content.setLibraryDir(dir)` after
  saving, which re-watches and reloads.
- **API naming.** Files use snake_case keys (`follow_ups`, as in the wireframes); API objects
  use camelCase (`followUps`), matching the existing API (`resolvedPath`).

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| `buildSnapshot` orchestrates six steps in one function (may approach 30 lines) | It reads as the pipeline in one place | Splitting it hides the order that the reference rules depend on |
| Rubrics YAML, personas Markdown (D-024) | README and architecture disagreed | Supporting both formats for each type is speculative |
| `createContentLibrary` is about 33 lines | Two-thirds is the returned interface object, one line per method; the reload logic is already split out (`singleFlight`) | Splitting the object literal would scatter one interface over several functions |
