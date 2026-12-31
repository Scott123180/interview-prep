# API contracts: Small talk (028)

- `POST /api/sessions`: body may carry `smallTalk: true`. 422 `invalid_setup`, field `smallTalk`, for system design or coding.
- `POST /api/loops`: body may carry `smallTalk: true`; applied to round 1; refused as round 1's setup refusal when round 1 is design or coding.
- `GET /api/sessions/:id`, turn events: `transcript` may hold question-0 entries (`small-talk` interviewer lines, `answer` replies); `questionNumber` is 0 during the warm-up; `setup.smallTalk` echoes the choice.
- `GET /api/sessions/:id/feedback`, grade events: `report.smallTalk` as in data-model.md.
- `GET /api/personas`: persona may carry `smallTalk`.
