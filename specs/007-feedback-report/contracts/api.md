# API: feedback report (007)

All under `/api`, loopback only. Errors use `ApiError`. Shapes: data-model.md.

## GET /sessions/:id/feedback

200 `FeedbackView`. Reads the session (live or `session.md`) and `feedback.md` when it exists
(`state: ready`, or `invalid` with `issue` naming the file and the field). `state: grading` while a
grade runs. 404 `not_found` when there is no such session; 422 `validation_failed` when
`session.md` itself is invalid (as 006's GET).

## POST /sessions/:id/feedback

Body `GradeRequest` `{ replace?: boolean }`.

- When a grade for this session is already running: joins it (no new AI call), whatever the body.
- 404 `not_found`; 400 `invalid_request` (body does not parse).
- 409 `session_active`: "This interview is still running. End it to get your report."
- 409 `nothing_to_grade`: "Nothing to grade: no question was answered in this session."
- 409 `no_rubric`: "No rubric grades <type> interviews. Add one in rubrics/ in your library."
- 409 `report_exists`: a `feedback.md` exists (valid or not) and `replace` is not `true`.
- 200 `Content-Type: application/x-ndjson`: `GradeEvent` lines: one or more `step`, then exactly
  one `done` or `failure`. The grade runs to its end even if the client disconnects. On failure
  nothing is written and an existing report stays.

AI: exactly one `forJob('grader').complete({ promptId: 'grader/system', system, prompt,
schema: GradeSchema, timeoutMs: 300000 })` per grade. The prompt holds the rubric, level, type,
persona name, the answered questions with their signals and their transcript entries; never the
scratchpad.
