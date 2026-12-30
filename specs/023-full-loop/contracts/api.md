# API: Full loop

All bodies are JSON; errors use the app's `{ error: { code, message, field? } }` shape.

## POST /api/loops

Body: `LoopRequest` (data-model.md). Checks every round (R4), saves `loops/<id>.yaml`, starts
round 1.

- 201 `{ loop: LoopView, session: SessionView }` (session = round 1, `setup.loop.round` 1)
- 422 `validation_failed`, field `rounds`, message `Round N (<name>): <reason>` (type unknown or not
  available, `full-loop` as a round type, persona not allowed, no questions, coding problem without
  tests, role archived or closed); nothing is saved
- 400 `invalid_request` for a malformed body (zod), 409 `no_library` without a library folder

## GET /api/loops/:id

- 200 `LoopView`
- 404 `not_found` for an unknown id; 422 `validation_failed` naming `loops/<id>.yaml` and the field
  for an invalid file

## POST /api/loops/:id/next

Starts the first round without a valid session.

- 201 `{ loop: LoopView, session: SessionView }`
- 409 `round_running` while a round's session is active; 409 `loop_finished` when every round has a
  session; 422 `validation_failed` when the round can no longer start (role closed, no questions), field
  `rounds`; 404 as above

## POST /api/sessions (006, changed)

A body with `loop` is refused: 422 `validation_failed`, field `loop`, "Loop rounds start from their
loop." Only the loop service sets the link.

## GET /api/history (008, changed)

Each entry gains `loop: { id, round, of } | null`.
