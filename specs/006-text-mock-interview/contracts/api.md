# API: practice sessions (006)

All under `/api`, JSON unless noted, loopback only (001's host guard). Errors use `ApiError`.
Shapes: data-model.md.

## GET /personas

200 `{ personas: Persona[] }` — personas of kind `interviewer`, built-in and library merged by id,
sorted by name.

## POST /sessions

Body `PracticeSetup`. Creates the session folder and `session.md` (status `active`, no questions
yet), plans the questions, prepares the interviewer conversation (no AI call yet).

- 400 `invalid_request`: the body does not parse.
- 409 `no_library`: no library folder ("Choose a library folder in Settings before practicing.").
- 422 `validation_failed` with `fields` and `field` naming the problem:
  `type` (unknown category; system design / coding "arrive in M7"), `level` (not on the scale),
  `persona` (not an interviewer persona), `feedback` ("After each answer arrives with the feedback
  report."), `source` (unknown collection or question, question of another category, or "No
  questions match this choice: <source>").
- 201 `SessionView` (phase `interviewer`, questionNumber 0).

## GET /sessions/:id

200 `SessionView` of the live session, or read from `session.md` when the server has no live
session with that id (status `interrupted` when the file has no `ended`). 404 `not_found` when
neither exists or the id is not a valid folder name.

## POST /sessions/:id/turns

Body `TurnRequest`. Starts the interviewer's next turn: the opening (first call), the reply to
`answer`, or the pending message again after a failure (Try again).

- 404 `not_found`; 409 `session_busy` (a turn is running); 409 `session_ended`; 409
  `session_paused`; 400 `invalid_request` (answer missing in phase `answer`, given in phase
  `interviewer`, empty, or longer than 20 000 characters).
- 200 `Content-Type: application/x-ndjson`, one `TurnEvent` per line: zero or more `text`, then
  exactly one `done` or `failure`. The answer is saved before the first line is written. The turn
  runs to the end and is saved even if the client disconnects.

## POST /sessions/:id/pause · POST /sessions/:id/resume

200 `SessionView`. Pause: 409 `session_busy` while a turn runs, 409 `session_ended`; pausing a
paused session or resuming a running one is a no-op.

## POST /sessions/:id/end

200 `SessionView` with `endedAt` set and status `ended-early` (or `completed` after the closing
turn). Closes the conversation. Ending an ended session returns it unchanged. While a turn runs,
the end is recorded at once and the running turn's text is dropped.

## PUT /sessions/:id/scratchpad

Body `ScratchpadRequest`. Writes `scratchpad.md`. 200 `{ savedAt }`. 404 `not_found`; 400
`invalid_request` (over 100 000 characters). Allowed after the end too.
