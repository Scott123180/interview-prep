# API: speech to text and voice answers (016)

All under `/api`, loopback only. Errors use `ApiError`; speech failures use code `stt_failed`
(status 503) with the plain message.

## GET /settings/stt

200 `SttView`. Re-probes installation and the model cache (file checks); asks the running sidecar
for its health. Never starts the sidecar.

## PUT /settings/stt

Body `SttSettings` (camelCase). 400 `invalid_request` when it does not parse; 409 `config_invalid`
when the personal file is not valid YAML. Writes the personal `stt.yaml` (keeping comments and
other keys). When model or device changed, a running sidecar is stopped (next use starts it with
the new settings). 200 `SttView`.

## POST /settings/stt/restart

Stops the sidecar and starts it again (also starts a stopped one). 200 `SttView` (status
`starting`/`ready`/`failed`…). Not installed / download needed: 200 with that status.

## POST /settings/stt/download

Starts the model download (starts the sidecar if needed). 200 `SttView` with `downloading`.

## POST /stt/transcribe

Raw body = audio (`Content-Type` audio/*), 1 byte to 25 MB (413 `too_large` above). 200
`Transcript`; 503 `stt_failed`; 400 `invalid_request` for an empty body. Nothing is kept. Used by
Settings › Test microphone.

## POST /sessions/:id/recordings

Raw body = audio, same limits. The session must be running and waiting for an answer (409
`session_busy` / `session_paused` / `session_ended` as for turns; 404). Transcribes and holds the
recording as the session's pending recording (replacing any previous one). 200 `RecordingView`;
503 `stt_failed` (the recording is not held).

## POST /sessions/:id/turns (changed)

Body `TurnRequest` may add `recording: <id>` with `answer`. 400 `invalid_request` "That recording
is no longer available. Record your answer again." when the id is not the pending recording. The
answer is saved with its delivery entry (and audio when keep audio is on) before streaming starts.

## SessionView (changed)

`setup.answerBy` and `delivery` (list of `DeliveryEntry`), also when read back from the file.
