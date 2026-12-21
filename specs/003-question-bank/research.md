# Research: Question bank (003)

## R1. Rendering question files

- **Decision**: build a `yaml` `Document` from an ordered plain object and stringify it. Key
  order: `id, title, category, subcategory, tracks, levels, difficulty, tags, signals,
  follow_ups, rubric, source, starter_code, tests`, then preserved unknown keys in their original
  order. `tracks`, `levels` and `tags` use flow style (`[em, senior_em]`) like the seed files;
  `signals`, `follow_ups` and `tests` use block style. Empty lists and unset optional fields are
  omitted (they load back as the same defaults). `id` is always written. Body: the trimmed
  question text plus a trailing newline.
- **Rationale**: matches the hand-written seed files, so a saved file reads like the documented
  format; the `yaml` package quotes values only when needed (`"Did HR get involved? When?"`).
- **Alternatives**: `gray-matter.stringify` (uses js-yaml, a second YAML dialect, D-027);
  string templates (quoting bugs).

## R2. Reusing 002's rules (validation and parsing)

- **Decision**: add to `content/index.ts`: `validateQuestionSource(snapshot, src)` (wraps
  `parseQuestion` + `questionProblems` with the snapshot's taxonomy, scale and rubric ids),
  `parseFrontMatter(text)` (the safe YAML-only gray-matter call, used to keep unknown keys and to
  read sessions), `slugify(text)` (the id-from-name rule), and `ContentLibrary.roots()`.
- **Rationale**: one implementation of the format; written files are valid by construction. The
  additions are exports of existing behavior, not new logic in 002.
- **Alternatives**: zod-only validation of the draft (misses reference checks and the round trip).

## R3. Field error mapping

- **Decision**: a load issue's `field` maps to the form field: `title`, `text`, `category`,
  `subcategory`, `difficulty` as is; `tracks*` → `tracks`; `levels.N` → `levels`; `tags.N` →
  `tags`; `signals.N` → `signals`; `follow_ups.N` → `followUps`; `id` → `title` (the id comes
  from the title); anything else → `form`. Messages keep 002's wording. Multiple issues on one
  field are joined.
- **Rationale**: errors appear next to the field the person typed into (FR-020).

## R4. Ids and file names

- **Decision**: new ids: `slugify(title || first line of text)`, cut at the last hyphen before 60
  characters. Unique: append `-2`, `-3`, … until no loaded question (either root) has the id and
  no file exists at `questions/<category>/<subcategory>/<id>.md`. Library copies of built-in
  questions keep the id; if the target file name is taken, the file name gets the suffix while
  the front matter keeps the id. Collections follow the same rule in `collections/`
  (`.yaml` and `.yml` both checked).
- **Rationale**: readable, stable ids; never overwrite (spec US3-4, edge cases).

## R5. Atomic write and safety

- **Decision**: `mkdir -p` the folder, write `.<name>.<random>.tmp` in the same folder, `rename`
  over the target. Resolve every target with `path.resolve(libraryDir, rel)` and check it stays
  inside the library folder. Refuse (409 `read_only`) when the library folder equals or is inside
  the built-in content folder, or when there is no library folder. Map `EACCES`/`EPERM`/`EROFS`
  to 422 `not_writable` with the folder named; other errors to 500 `write_failed`.
- **Rationale**: no half-written file is ever loaded (hidden names are ignored by 002); SC-004.

## R6. Practice history for "Never practiced"

- **Decision**: `practicedQuestionIds(libraryDir)` lists `sessions/*/session.md`, parses front
  matter with `parseFrontMatter`, and collects string ids from a `questions` list. Missing
  folders, unreadable files and files without that list contribute nothing. Read on demand per
  request (no index), as sessions do not exist before M2.
- **Rationale**: the smallest rule that makes the smart collection real (D-041). Validating and
  reporting session files is M2's job, when the session format is specified.
- **Alternatives**: a sessions index in 002's snapshot (premature; the format is M2's).

## R7. E2E isolation

- **Decision**: two Playwright projects sharing the one pair of servers: `main` (every spec but
  settings) and `settings` (`dependencies: ['main']`). Journeys use unique names (timestamped
  titles and collection names) and assert on their own items, never on exact totals.
- **Rationale**: the settings journey switches the shared library folder; a write journey running
  at the same moment would write to one folder and read from another.
- **Alternatives**: restoring the folder at the end of the settings test (still races while it
  runs); separate servers per spec (doubles startup).

## R8. Web data loading

- **Decision**: small hooks over `fetch` (`useApi(load, deps)` returning loading / data / error
  and a `reload`), one generic `request(schema, url, init)` returning `Result<T>`, responses
  validated with the shared zod schemas. No data library.
- **Rationale**: three screens with simple reads; a cache library is speculative (VIII).

## R9. Accessible tabs and selection

- **Decision**: WAI-ARIA tabs (tablist, roving tabindex, Left/Right/Home/End). Rows have a
  labelled checkbox ("Select <title>"). The breadcrumb is an `h2` so screen-reader users hear the
  current view. Status messages go to one `role="status"` region per screen. Form errors: each
  field gets `aria-invalid` and `aria-describedby` to its message; a summary at the top lists
  them and focus moves to the first invalid field.
- **Rationale**: constitution VII; matches the 001 settings form pattern.
