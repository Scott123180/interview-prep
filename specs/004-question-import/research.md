# Research: Question import (004)

## R1. Where files are parsed

- **Decision**: The browser only reads the chosen files as text (`File.text()`) and sends
  `{ path, size, text }` to the server; all parsing, guessing, duplicate checks and validation
  run on the server (`POST /api/import/preview`). The browser does not read files over the size
  limit or of unsupported types; it sends their path and size so the server lists them.
- **Rationale**: one implementation of every rule (002's YAML-only front matter parser, the
  taxonomy, the scale, the existing questions for duplicates) and it is unit-testable in Node.
  The server is the only place that writes, so it must validate anyway.
- **Alternatives**: parse in the browser (duplicates the parser and the rules, needs the whole
  index client side); a server-side folder path (the brief makes it optional; reading the disk
  by path widens the attack surface; left out, D-058).

## R2. Untrusted input

- **Decision**:
  - Markdown front matter goes through 002's `parseFrontMatter` (YAML only; `---js`, `---json`
    refused, D-037).
  - YAML files use `yaml`'s `parse` with the core schema and its default alias cap
    (`maxAliasCount: 100`), so no custom tags run and alias bombs fail.
  - JSON uses `JSON.parse`.
  - CSV uses `csv-parse/sync` (new dependency, RFC 4180, MIT, no dependencies) with `bom: true`,
    `skip_empty_lines: true`, `relax_column_count: true`.
  - Limits (shared constants): 1 MB per file, 5 MB per batch, 200 files, 1,000 questions; the
    import routes add a 6 MB request body limit (`hono/body-limit`).
  - Ids come only from `slugify`/`baseId` (lowercase letters, digits, hyphens) or an explicit id
    that matches the id pattern; paths come from validated taxonomy ids; every write still goes
    through 003's `insideLibrary`. Source file names are labels only, never paths on disk.
  - The collection name's source label is stripped of control characters and cut to 80
    characters.
- **Rationale**: the brief's rules; each is cheap and testable.
- **Alternatives**: PapaParse (larger, browser oriented), a hand-written CSV splitter (the brief
  forbids it).

## R3. Category guess

- **Decision**: (1) explicit `category` (or `type`) resolved by id, by `slugify(value)` (so
  `people_management` and `People management` work) or by name; `subcategory` resolved the same
  way within it; if missing or unknown, guessed by keywords within that category, else its first
  subcategory. (2) Otherwise keyword scoring over the normalized title, text and tags: each
  subcategory's keywords (its name, its id words and an optional `keywords` list in the taxonomy
  file) score 2 per phrase found, its category's name and keywords score 1; the highest score
  wins, ties go to taxonomy order. (3) Score 0 → no guess ("Needs a category").
- **Taxonomy keywords**: 002's subcategory and category schemas gain an optional `keywords`
  list (D-056); the built-in `taxonomy.yaml` gets a few per subcategory ("rate limit",
  "underperform", "consensus", …). A library taxonomy can add its own.
- **Rationale**: content is data (README); no AI in M1; predictable and testable.
- **Alternatives**: hard-coded synonym map in code (not user-extendable); AI (M2+).

## R4. Duplicate detection

- **Decision**: `normalize(s) = s.normalize('NFKC').toLowerCase()`, every run of Unicode
  punctuation or symbols (`\p{P}\p{S}`) replaced by a space, whitespace collapsed, trimmed. A row
  is a duplicate when its normalized text equals the normalized text or title of an existing
  question (first in index order wins), else of an earlier question row in the batch. Empty
  normalized text is never a duplicate (such rows are errors anyway).
- **Rationale**: D-051; the wireframe's example of a reworded question is a near match that v1
  does not catch, logged as a known limit.

## R5. Validation of rows

- **Decision**: each row's draft is checked by 003's writer (`QuestionWriter.check`, new), which
  renders the file with a stand-in id and runs 002's `validateQuestionSource` (the round-trip
  rule of D-043). With no category yet, a stand-in category is used and category issues are
  dropped. Field errors come back keyed by draft field and are shown with file keys
  (`follow_ups`).
- **Raw field shapes** (before the schema): list fields accept a list of strings/numbers or a
  string split on `;`; other shapes are errors naming the field. `text` falls back to `question`;
  `category` falls back to `type`; `follow_ups` falls back to `followUps`.

## R6. Writing the batch

- **Decision**: 003's `QuestionWriter` gains `createMany(items)` and `removeMany(ids)`;
  `CollectionStore.create` gains an optional `{ description, questions }`. `createMany`
  validates every item first (any error → 422 with fields `items.<i>.<field>`, nothing written),
  assigns ids free in the index, the batch and on disk, writes each file atomically, removes the
  written files if any write fails, and reloads the index once. The importer then creates the
  collection; if that fails it calls `removeMany` so nothing from the batch remains (FR-021).
- **Rationale**: one reload instead of up to 1,000; one write path (constitution VIII, D-043).
- **Alternatives**: calling `create` per question (N reloads, partial batches on failure).

## R7. Date and collection name

- **Decision**: the server's local date (`YYYY-MM-DD`, injectable clock for tests);
  `Imported: <source> (<date>)`; description `"<n> questions imported from <source> on
  <date>."`; id from `baseId(name)` with a numeric suffix when taken (003's `firstFree`).

## R8. Folder pick and drop

- **Decision**: a second file input with the `webkitdirectory` attribute (set through a ref,
  since React has no typed prop) gives every file with its `webkitRelativePath`. The source label
  is the first path segment. The drop zone accepts files (`DataTransfer.files`); a dropped
  folder is not expanded (D-058) and the zone says to use "Choose a folder" for folders. Hidden
  files and anything inside a hidden folder are dropped in the browser.
- **E2E**: Playwright's `setInputFiles` with a directory path fills a `webkitdirectory` input.

## R9. E2E shape and timing

- **Decision**: two journeys in `e2e/question-import.spec.ts`: (1) Question bank → Import →
  choose the four format fixtures plus the duplicates/errors CSV → review (guesses, duplicates,
  errors, skipped file) → change one category → import → Done → collection in the bank; files
  checked on disk. (2) Choose the fixture folder → review counts and the skipped file → Back
  (nothing imported, so the parallel run of journey 1 is unaffected). Fixture texts use words no
  other spec searches for.
