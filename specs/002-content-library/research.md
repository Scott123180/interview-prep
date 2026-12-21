# Research: Content library (002)

## R1. Front matter parsing

- **Decision**: gray-matter 4 with a custom YAML engine that calls `yaml.parse` (the `yaml`
  package already used for the app config). Pass options on every call so gray-matter's
  content-keyed cache is bypassed.
- **Rationale**: the constitution names gray-matter for content. Its default engine (js-yaml 3)
  turns dates into `Date` objects and differs from the config parser; one YAML parser (YAML 1.2
  core schema) keeps behavior identical across files.
- **Alternatives**: a hand-written `---` splitter (less code, but re-implements edge cases such
  as `---` inside the body and BOM handling); js-yaml engine (dates become objects).

## R2. File watching

- **Decision**: chokidar 5 behind a `WatchSource` interface, `ignoreInitial: true`, ignoring
  dot-files and dot-folders. Only existing roots are watched; a root that appears later is picked
  up when the library setting is saved or on restart.
- **Rationale**: the architecture names chokidar; it smooths over platform differences in
  `fs.watch` (rename storms on macOS, editors that write via temp file and rename).
- **Alternatives**: `fs.watch(dir, { recursive: true })` (no extra dependency, but throws on
  missing folders and reports editor temp-file renames inconsistently across platforms).

## R3. Reload strategy

- **Decision**: full rebuild of the snapshot on any change, debounced 200 ms, single-flight
  with one queued rerun. A file that vanishes between listing and reading is skipped (the
  deletion event triggers another reload); other read errors become issues.
- **Rationale**: a few thousand small files build in well under a second; a full rebuild is
  trivially consistent with "rebuildable from files" (FR-016) and has no incremental-state bugs.
- **Alternatives**: incremental per-file updates (faster for huge libraries, but cross-file
  references such as taxonomy and duplicates make it error-prone); no debounce (a `git pull`
  would rebuild once per file).

## R4. Validation and issue shape

- **Decision**: `safeParse` each file; map every zod issue to `{ file, origin, field, message,
  severity }` where `field` is the issue path joined with dots (`tracks.0`) or `(file)` for
  whole-file problems (unreadable, no front matter, YAML error, not a mapping). Reference errors
  are added after merging with the same shape. Unknown keys are ignored (loose objects).
- **Rationale**: matches feature 001's `ConfigError` (`field: '(file)'`), so the UI can render
  all problems the same way.
- **Alternatives**: strict objects (catch typos such as `followups`, but reject files written
  by other notes tools, which import in 004 must accept).

## R5. Merge rules

- **Decision**: questions, rubrics, personas and collections merge by id (library wins); within
  one root, the first file by sorted relative path wins and later duplicates are errors naming
  the first. Taxonomy merges categories and subcategories by id. Scale is replaced as a whole.
- **Rationale**: the architecture says a user file with a matching id overrides a built-in
  one; the wireframes say the taxonomy is user-extendable; the scale is an ordered ladder the
  app owns, where a partial merge would have no obvious order.

## R6. Search

- **Decision**: lowercase the query, split on whitespace, and require every word to appear as a
  substring of the question's title, text or tags (lowercased). No ranking; results use the
  standard order.
- **Rationale**: simple, predictable, fast on thousands of questions; 003 can add ranking.
- **Alternatives**: fuzzy search library (another dependency and less predictable results).

## R7. Coding fields

- **Decision**: `starter_code` (string) and `tests` (list of `{ input, expected }` strings) are
  optional and only shape-checked. The coding round (021) may refine them.
- **Rationale**: the wireframes README lists them; the runner that gives them meaning arrives
  in M7.

## R8. Built-in content location

- **Decision**: the server resolves `content/` relative to its own source file
  (`apps/server/src/index.ts` → `../../../content`).
- **Rationale**: works from any working directory (dev, E2E webServer, `npm start`).
