# API contract: Live feedback and coach hints

## POST /api/sessions (changed)

`feedback: 'after-each' | 'hints'` is accepted only for behavioral, people-management and open-ended types; otherwise 422 `validation_failed`, field `feedback`, message "After each answer and live coach hints are for behavioral, people management and open-ended interviews.". `POST /api/loops` has no feedback field (rounds use `end`).

## POST /api/sessions/:id/coach-hints

Body `{ auto?: boolean, draft?: string }`.

- 200 `{ hint, session }`; `hint` null only for `auto` when the question already has its automatic hint.
- 404 no session; 409 `session_ended` when only a file; 409 `hint_refused` (not a conversation interview, paused, small talk, interviewer replying, not waiting for an answer, ended); 409 `no_more_hints` (3 for this question); 409 `busy` (a hint is on its way); 422 `validation_failed` field `feedback` (`auto` without the `hints` timing); 502 `ai_failed` with the provider's plain message (nothing recorded).

## POST /api/sessions/:id/answer-notes

Body `{ answer: number }`.

- 200 `{ note, session }` (the saved note when there is one; concurrent requests share one grader call).
- 404 no session; 409 `session_ended` (not running); 409 `note_refused` (timing is not `after-each`, no such answer, a small-talk reply, the session has ended); 409 `no_rubric`; 502 `ai_failed` (nothing saved).
