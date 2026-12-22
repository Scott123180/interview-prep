# Research: Context inbox

## R1. How watched files become items

- **Decision**: `scan()` on every list plus a debounced chokidar watch of `inbox/` (depth 0)
  through content's `createDebouncedWatcher` with an injectable `WatchSource`. Supported files
  that are not items are read into a new item and the original is moved to `inbox/done/`.
- **Rationale**: the scan makes the list correct even if the watcher misses an event (network
  drives, editors that write through temp files); the watcher lets files be picked up while the
  screen is closed. Moving the original guarantees it is read once and is still kept.
- **Alternatives**: watcher only (misses events, hard to test); a "seen files" list (one more
  file to keep consistent); leaving originals in place and remembering them by name (renamed or
  re-saved files would be read twice).

## R2. Parsing `.eml` and `.pdf`

- **Decision**: `postal-mime` 4.2 (MIT-0, no dependencies, used by Cloudflare Email Workers) for
  `.eml`; `unpdf` 3.1 (MIT, no dependencies, unjs; serverless pdf.js build) for `.pdf`. A spike
  extracted text from a generated one-page PDF and decoded a quoted-printable email correctly.
- **Rationale**: both are small, maintained and run in Node with no native code.
- **Alternatives**: `mailparser` (more dependencies); hand-written MIME parsing (charsets and
  encodings); `pdf-parse` (old pdf.js); `.docx` via `mammoth` deferred (D-134).

## R3. The extraction answer schema

- **Decision**: a `z.union` of one object per suggestion kind, each with a literal `kind`, a
  `quote` and nullable optional fields. `z.toJSONSchema` gives `anyOf`, which structured outputs
  accept; zod re-checks the answer (constitution V).
- **Rationale**: typed per kind, no field soup; `anyOf` rather than `oneOf` (discriminated
  unions) for broad structured-output support.
- **Alternatives**: one flat object with every field nullable (weak typing, more checks by hand);
  one call per kind (more spend).

## R4. Quote checks

- **Decision**: reuse 007's `findQuote` (normalized case, spacing, quote marks and dashes; exact
  passage returned), moved to shared. Suggestions failing it are dropped and counted; for
  questions, each question is checked and an empty questions suggestion is dropped.
- **Rationale**: one matcher, same behavior the person already sees in feedback.

## R5. Change log and undo

- **Decision**: `inbox/changes.jsonl`, one JSON line per apply (`id`, `at`, `item`,
  `suggestion`, `role`, `type`, `summary`, `before`, `after`) and per undo (`id`, `at`, `undo`:
  change id). Ids `c1`, `c2`… from the line count. Undo checks the current value against `after`.
- **Rationale**: append-only like the timeline; readable; the state (undone or not) is rebuilt by
  reading the file; refusing on mismatch never overwrites a later change.
- **Alternatives**: per-role change logs (the inbox view would read every role); storing undo
  state in the item file (two sources of truth).

## R6. Questions into the import review

- **Decision**: the import gains `previewEntries(label, entries)` that runs the same row builder
  as files (category guess with the AI's category as the "file" category, keywords otherwise;
  duplicates; field checks). Paste in Import has its own small extraction call. Inbox questions
  are previewed from the stored suggestion (no second AI call).
- **Rationale**: the review step, duplicate detection and writer checks are reused unchanged.
