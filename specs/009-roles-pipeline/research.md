# Research: Roles pipeline

## R1. Index: stat-checked cache, not a watcher

- **Decision**: reuse 008's pattern. Every list lists `roles/`, stats each `role.yaml`, and
  re-reads only files whose `mtimeMs:ctimeMs:size` changed. The timeline is read whole on the role
  page (one small file).
- **Rationale**: hand edits show on the next request with no debounce window (SC-004); 100 roles
  cost 100 `stat`s.
- **Alternatives**: adding roles to 002's watched snapshot (couples content loading to user
  data, debounce delay); no cache (re-parses YAML every request; fine at 100 but needless).

## R2. Timeline as JSON Lines, append-only

- **Decision**: one JSON object per line, `{"at": ISO, "kind": ..., ...}`, appended with
  `appendFile`. A line that is not JSON or fails the schema is skipped and reported with its line
  number; blank lines are ignored.
- **Rationale**: the library layout names `timeline.jsonl`; appends never rewrite history and a
  short single `write` with `O_APPEND` is not interleaved.
- **Alternatives**: a `timeline:` list inside `role.yaml` (every event rewrites the role file,
  merge conflicts in git).

## R3. Where the suggestion lives

- **Decision**: `level` (with `status: suggested | confirmed`) plus `suggestion` (only while a
  confirmed level exists). Confirm resolves against the pending candidate.
- **Rationale**: the brief asks for "the mapped level with its status"; spec US4-7 needs a new
  suggestion beside a confirmed level that stays in effect; feature 011 reads `level` when its
  status is confirmed.
- **Alternatives**: keeping the suggestion only in the browser until confirmed (lost on reload;
  not visible in the file); two slots `confirmed`/`suggested` without status (does not match the
  layout's "status").

## R4. The calibration AI job

- **Decision**: a new job `calibration` (`claude-opus-5-5`, `medium`), prompts in
  `prompts/calibration/`, one `complete` call with a 120 s limit.
- **Rationale**: D-118. Medium effort is the coach's setting for reasoning at conversational
  speed; the answer is small.
- **Alternatives**: `extraction` (low effort, shared with import/inbox tuning), `planner` (high
  effort, slow), `coach`.

## R5. Constraining the level in the answer

- **Decision**: build the zod schema per call with `level: z.enum(<track level ids>)`; the JSON
  Schema sent with `--json-schema` then lists exactly those ids.
- **Rationale**: the CLI enforces it, and the zod re-check turns a stray id into the typed
  `invalid_output` failure (spec edge case) without extra code.
- **Alternatives**: a free string plus a manual check (works, but lets the model wander).

## R6. Drag and drop

- **Decision**: native HTML5 drag-and-drop on cards (`draggable`, `dataTransfer` with the slug)
  and lanes (`dragover` / `drop`), plus a stage `<select>` on every card for keyboard, touch and
  screen-reader use.
- **Rationale**: no dependency; the select satisfies WCAG 2.5.7 (dragging movements) and is
  what E2E drives.
- **Alternatives**: dnd-kit (new dependency, more keyboard work than a select).

## R7. AI failure over plain JSON

- **Decision**: `POST /api/roles/:slug/level/suggest` answers the updated role detail, or 502
  `{ error: { code: 'ai_failed', message } }`.
- **Rationale**: one short call, no progress steps, so no NDJSON stream is needed (unlike
  grading); the shared `request()` client already surfaces `error.message`.
- **Alternatives**: NDJSON progress like 007 (no steps worth showing).
