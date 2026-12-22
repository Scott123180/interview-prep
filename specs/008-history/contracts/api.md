# API: History (008)

All under `/api`, loopback only. Errors use `ApiError`. Shapes: data-model.md.

## GET /history

Query: `HistoryQuery` (`type`, `subcategory`, `persona`, `grading`, `from`, `to`, `q`).
Malformed `grading`, `from`, `to` are ignored; an over-long `q` is cut to 200 characters.

200 `HistoryList`. No library folder: `{ sessions: [], total: 0, options: empty, issues: [],
library: false }`. Every call reflects the files at that moment (added, edited, removed).

## GET /questions/:id/attempts

200 `AttemptList` for every session whose `questions` list holds `id` (an unknown id simply has no
attempts). Invalid session files are skipped.

## DELETE /sessions/:id

Removes `sessions/<id>/` and everything in it.

- 404 `not_found`: the id is not a valid folder name, there is no library, or the folder has no
  `session.md`.
- 409 `session_busy`: "This session is being graded. Delete it once grading finishes."
- 409 `session_active`: "This interview is still running. End it before deleting it."
- 200 `{ deleted: id }`.

## Reused (007)

`GET /sessions/:id/feedback` → `FeedbackView` feeds the session page (transcript, scratchpad,
report, `blocked`).
