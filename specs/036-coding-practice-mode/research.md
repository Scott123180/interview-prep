# Research: 036 coding practice mode

## R1. Where solo attempts live
- **Decision**: a session folder with `type: solo-coding` and a `solo:` front matter block; the
  interview fields become optional only for such files (D-560).
- **Rationale**: History's index, delete, attempts-by-question and the facts the plan and Trends
  read all key on `sessions/<id>/session.md`; one layout keeps them working.
- **Alternatives**: a new `attempts/` folder (second index, filters and delete); filling persona,
  length and AI with neutral values (misleading file content).

## R2. State of an attempt between requests
- **Decision**: read-modify-write of the file per request through one serialized queue; in-memory
  only `running` and `reviewing` sets.
- **Rationale**: an attempt may be resumed days later, after restarts; no live session to recover.
- **Alternatives**: a live in-memory session like 006 (needs recovery and an end; the solo mode has
  no end).

## R3. Time on the attempt
- **Decision**: the page counts the time it is open and visible on the attempt (Page Visibility)
  and sends `elapsedMs` with each save, run, hint, approach and reference; the server keeps the
  maximum (D-562). The stopwatch and countdown display that same clock.
- **Alternatives**: server wall-clock between first and last request (counts nights away).

## R4. Header that never squeezes its pills
- **Decision**: three width tiers from `matchMedia` (≥1280 full; <1280 upcoming phases without
  times and the AI line in the title tooltip; <1080 a phase `<select>`; <900 wrap allowed).
  Pills, tabs and buttons `flex: none; white-space: nowrap`; only the round or problem title
  shrinks with an ellipsis. E2E measures `scrollWidth <= clientWidth` on every header control at
  several widths (SC-003).
- **Alternatives**: container queries (cannot switch a stepper for a select without rendering
  both); a CSS-only hide of both variants (duplicates controls for screen readers).

## R5. Splitters
- **Decision**: a `role="separator"` element with `aria-valuenow/min/max`, pointer capture for
  dragging, arrow keys ±5, Home/End, double-click resets; sizes stored per screen kind
  (`interview-prep.workspace.round`, `.solo`) and clamped on read.
- **Rationale**: the WAI-ARIA window splitter pattern; no library needed.

## R6. Shortcuts inside CodeMirror
- **Decision**: one window `keydown` listener in the capture phase handles Ctrl/Cmd+Enter,
  Ctrl/Cmd+Shift+Enter, Ctrl+Shift+M and F6 before CodeMirror (its default keymap binds
  Mod-Enter); `?` opens the list only outside text fields.

## R7. Next problem order
- **Decision**: among problems in the filter that are not solved: the pattern with the lowest
  solved share (solved ÷ total in the filter) first, ties by taxonomy order; then easy, medium,
  hard (missing difficulty last); then attempted before new; then title. Pure function in shared.

## R8. Review
- **Decision**: `forJob('grader').complete` with `promptId: 'grader/solo-review'`, prompt file
  `prompts/grader/solo-review.md` (problem statement, signature, the code with line numbers, the
  latest run summary, the reference complexity), schema: summary, verdict (correct / partly /
  incorrect), complexity { time, space, matches, note }, up to 8 comments { line, text }; 300 s
  limit like 007. Saved under `solo.review` with provider, model and effort.

## R9. Reference solution
- **Decision**: served by `POST /api/solo/attempts/:id/reference` only when the attempt has a
  Submit; text from `coding/reference/<id>.py`; 404 `no_reference` when the file is missing.
  Records `reference_at_ms`; "solved with help" when the first passing Submit is after it.

## R10. Plan credit
- **Decision**: in `progressOf`, a solved solo fact matches `drill` items with `category: coding`
  or `question:` equal to its problem (in its plan week, foundation or its role layer rule
  unchanged); never `mock` items. Readiness needs a score, which solo facts never have.
