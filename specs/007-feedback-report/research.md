# Research: Feedback report (007)

## R1. One grader call per session

- **Decision**: one `forJob('grader').complete` per session, with a 300 s time limit.
- **Rationale**: 006 sessions have at most 6 questions and answers of at most 20 000 characters;
  a whole session fits comfortably in one request. One call yields a coherent session-level hiring
  signal and consistent dimension scores. High effort on Opus can take minutes for a long session,
  so the D-066 one-shot default (180 s) is raised for this call only.
- **Alternatives**: one call per question plus a summary call (more cost and latency, and the
  signal would be stitched together); streaming conversation (no schema validation).

## R2. Choosing the rubric

- **Decision**: (1) the rubric named by most answered questions (that exists; tie → the earliest
  question); (2) rubrics whose `categories` include the session type and whose `tracks` include
  the level's track (missing `tracks` = both), preferring `id === type`, then by id; (3) `general`;
  (4) otherwise grading is refused with `no_rubric`.
- **Rationale**: a single rubric per session keeps the dimension panel coherent (wireframe note 2).
  Question references let a strategy question use the leadership rubric. Tracks let behavioral
  questions be graded with EM or IC expectations.
- **Alternatives**: one rubric per question with mixed dimension panels (cluttered); a `default:`
  flag in rubric files (another field to keep unique across files).

## R3. Checking quotes

- **Decision**: build a normalized copy of each candidate answer (lower case; curly quotes →
  straight; en/em dashes → `-`; runs of whitespace → one space; trailing `.…` of the quote ignored)
  with an index map back to the original. A quote whose normalized form occurs in the normalized
  answer is replaced by the exact original passage (repaired if different). Evidence quotes may
  come from any answer of the session; highlights only from that question's answers. Unmatched
  quotes are dropped. If more than half of all quotes are dropped, the answer is unusable
  (`invalid_output`, Try again). Counts of repaired and dropped quotes are saved.
- **Rationale**: models often change spacing or quote marks; the person must be able to trust
  that every quote is theirs (SC-002). Dropping a few invented quotes keeps an otherwise good
  report; many invented quotes signal a bad grade.
- **Alternatives**: reject on any mismatch (wastes good grades); fuzzy edit-distance matching
  (could "repair" to a passage that says something else).

## R4. Progress and concurrency

- **Decision**: `POST /api/sessions/:id/feedback` streams `GradeEvent` NDJSON lines (`step`, then
  `done` or `failure`), using 006's channel (exported from `practice/index.ts`). The grading task
  is held per session id; a second POST joins it (current step, then later events). The task runs
  to its end if responses go away. The last failure per session is kept in memory so a reloaded
  page shows it.
- **Rationale**: the same pattern as interviewer turns (D-079, D-080); no polling; only one grader
  call per session at a time.
- **Alternatives**: 202 + polling GET (timers in the UI and tests); Server-Sent Events (GET only).

## R5. Report file shape

- **Decision**: `feedback.md` with snake_case YAML front matter holding the whole report (contracts/
  files.md) and a generated Markdown body; only the front matter is read back (D-093).
- **Rationale**: readable and diffable; validation names the field; no prose parsing.

## R6. Grader prompts

- **Decision**: `prompts/grader/system.md` (no variables: role, scoring scale relative to the level,
  signal mapping, quote rules, outline rules, next step rules) and `prompts/grader/session.md`
  (variables `type_name`, `level_name`, `level_summary`, `persona_name`, `rubric`, `questions`). The
  rubric and question blocks are rendered as plain text from data by `graderPrompts.ts`.
- **Rationale**: prompts are files (constitution IV); the code only formats data.

## R7. Highlights in the browser

- **Decision**: `highlightSegments(text, highlights)` finds each quote's first occurrence in an
  answer, sorts by start, drops overlaps and returns plain/marked segments. A mark shows its colour
  and a visible kind label ("strong", "vague", "filler").
- **Rationale**: quotes are exact substrings after the server check, so a plain `indexOf` suffices.

## R8. "After each answer"

- **Decision**: stays disabled (D-092): it needs grading between interviewer turns inside the live
  session state machine and a panel in the live screen; it is not a small addition.
