# API: coding sessions (021)

Under `/api`, JSON, loopback only. Errors use `ApiError`. Shapes: data-model.md.

## POST /sessions (006, changed)

`type: coding` is accepted (no longer "arrives in M7"). The session plans exactly one question with a
`coding:` block (400 `invalid_setup` on `source` when none matches). `SessionView.coding` is present.

## PUT /sessions/:id/code

Body `{ language, code }` (code ≤ 100,000 chars). Writes `solution.<ext>`, makes `language` current,
rewrites `session.md`. 200 `{ savedAt }`. 400 `invalid_request`; 404; 409 `session_ended`;
409 `not_coding`.

## POST /sessions/:id/run

Body `{ mode: 'run' | 'submit', language, code }`. Saves the code first, then runs. 200
`{ result: RunResult, session: SessionView }` (a timeout or crash is a 200 with that status).
409 `run_busy` (a run is in progress), `session_ended`, `not_coding`; 404.

## POST /sessions/:id/hints

No body. Reveals the next rung. 200 `{ hint: { rung, atMs, text, source }, note: string | null,
session }`. 409 `no_more_hints`, `session_ended`, `not_coding`; 404.

## POST /sessions/:id/nudge

No body. 200 `SessionView` with the nudge in the transcript. 409 `nudge_refused` (not waiting for
an answer, busy, paused or a run in progress), `session_ended`, `not_coding`; 404.

## POST /sessions/:id/phase (020, changed)

Body `{ phase }`: a design phase id for design rounds, a coding phase id for coding rounds; 400
`invalid_request` for an id the round does not have; 409 `not_design` became `no_phases` for
sessions without phases.

## GET /coding/runtimes

200 `{ python: { available, version, message }, typescript: { available: true, version, message:
null } }`.

## POST /sessions/:id/turns (006)

Unchanged request; for coding sessions the message is built from the saved coding state.

## GET/POST /sessions/:id/feedback (007, changed)

`report.coding` present for graded coding sessions.
