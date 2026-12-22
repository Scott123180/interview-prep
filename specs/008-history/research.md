# Research: History (008)

## R1. Keeping the session record current

- **Decision**: An in-memory cache per session folder, validated on every read by `stat`-ing
  `session.md` and `feedback.md` (key `mtimeMs:size`); changed files are re-read and parsed,
  removed folders dropped, unchanged ones reused.
- **Rationale**: Files are the source of truth (constitution IV). The content watcher only watches
  content entries (questions, rubrics, …), not `sessions/`, and a debounced watcher would leave a
  window (200 ms+) in which a session just ended or graded is missing from History, which would
  make the E2E journeys and the person's own flow racy. Two stats per folder for 500 folders take
  a few milliseconds.
- **Alternatives**: add `sessions/` to the content snapshot (would rebuild every question on each
  interview turn, since `session.md` is rewritten after every change); a chokidar watcher on
  `sessions/` with invalidation (debounce window, one more watcher to manage on library switch);
  re-reading every file on each request (simple, but hundreds of reads per keystroke-level filter).

## R2. Search without a database

- **Decision**: Pre-fold each session's search text once per parse (per character: NFD, strip
  combining marks, lowercase; one output character per input character), match when every folded
  query term is a substring, and cut a ≤ 200 character snippet around the earliest match, widened
  to word boundaries, with marks for every term occurrence inside it.
- **Rationale**: Hundreds of sessions × ~20 kB is a few MB of text; substring scans over that are
  well under the 1 s budget. Keeping the folded text the same length as the original makes mark
  offsets valid for the original snippet.
- **Alternatives**: an inverted index or a search library (unneeded at this scale; a new
  dependency); regex per term (escaping and accents add complexity).

## R3. Where filtering happens

- **Decision**: On the server: the list route takes the query from the URL's own parameters and
  returns only matching entries plus filter options from the whole record.
- **Rationale**: Search must run where the transcripts are; one pure filter function keeps the
  rules in one place and unit-tested; the browser only maps URL ↔ query.
- **Alternatives**: send all entries to the browser and filter there (transcripts would have to
  travel too for search).

## R4. Session page data

- **Decision**: Reuse 007's `GET /api/sessions/:id/feedback`. Its `FeedbackView` holds the
  `SessionView` (transcript, scratchpad, facts), the report, the report state and the reason a
  session cannot be graded.
- **Rationale**: No new read route, and the page agrees with the feedback screen on whether a
  session can be graded.
- **Alternatives**: a `GET /history/:id` route duplicating the same data.

## R5. Deleting a session safely

- **Decision**: `DELETE /api/sessions/:id` refuses ids that are not folder names, folders without
  `session.md`, sessions being graded (409 `session_busy`) and running sessions (409
  `session_active`); practice and feedback forget in-memory state for the id; then the folder is
  removed recursively.
- **Rationale**: A new session reusing the same id (same date, type and persona) must not inherit
  a stale in-memory view or grading failure; deleting files under a running turn would be
  recreated by the next save.

## R6. URL state

- **Decision**: `useSearchParams` with `replace: true` for filter changes; search submits a form.
  Parameter names: `type`, `subcategory`, `persona`, `grading`, `from`, `to`, `q`.
- **Rationale**: Reload and shared links restore the view; no history entry per keystroke.

## R7. Seeding fixture sessions for E2E and screenshots

- **Decision**: `e2eEnvironment(name, { seed })` copies `e2e/fixtures/library/` into the new temp
  library before the servers start (both Playwright configs). Fixture sessions use the ownership,
  ambiguity, hiring and open-ended questions, never the conflict and failure questions the
  practice and feedback journeys pick, nor `people-underperformer`, which the collections journey
  expects to be never practiced.
- **Rationale**: No AI call and no UI-driven setup; the screenshot run gets graded sessions.
