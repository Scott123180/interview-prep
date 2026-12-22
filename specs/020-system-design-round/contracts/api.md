# API: system design sessions (020)

Under `/api`, JSON, loopback only. Errors use `ApiError`. Shapes: data-model.md.

## POST /sessions (006, changed)

`type: system-design` is accepted (no longer "arrives in M7"). The session plans exactly one
question; `SessionView.design` is present (phase `requirements`, timeline at 0).

## PUT /sessions/:id/design

Body `DesignSaveRequest` (`scene` and/or `notes`), at most 2 MB. Writes `diagram.excalidraw`
(scene, deleted elements dropped) and/or `notes.md`, re-serializes the diagram text, rewrites
`session.md`.

- 200 `{ savedAt, diagram }` (the diagram text after the save).
- 400 `invalid_request` (body does not parse, neither key, notes over 100 000, more than 5 000
  elements); 413 `too_large` (over 2 MB); 404 `not_found`; 409 `session_ended` (the session is not
  running); 409 `not_design` (not a system design session).

## POST /sessions/:id/phase

Body `{ phase }`. Makes the phase current (recorded at the elapsed time, suggestion cleared).
Same phase → unchanged. 200 `SessionView`. 400 `invalid_request` (unknown phase); 404; 409
`session_ended`; 409 `not_design`.

## GET /sessions/:id/diagram

200 `{ scene: { elements } | null, issue: string | null }` — `scene` null with `issue` null when
nothing was drawn (no file); with `issue` when the file cannot be read. Works for live and ended
sessions. 404 `not_found`.

## POST /sessions/:id/turns (006, changed for design sessions)

Unchanged request. The message to the interviewer is built from the saved design state at the
moment the answer arrives (D-325).

## GET /sessions/:id/feedback, POST /sessions/:id/feedback (007, changed)

`report.design` present for graded system design sessions.
