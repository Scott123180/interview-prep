# API: spoken voice (017)

All under `/api`, loopback only. Errors use `ApiError`; voice failures use code `tts_failed`
(status 503) with the plain message.

## GET /settings/tts → 200 `TtsView`

Scans the voices folder and probes the install (file checks); asks a running sidecar for health.
Never starts the sidecar.

## PUT /settings/tts

Body `TtsSettingsPatch` (any subset). 400 `invalid_request`; 409 `config_invalid` when the personal
file is not valid YAML. Writes only the given keys. A changed voices folder stops a running
sidecar. 200 `TtsView`.

## POST /settings/tts/restart → 200 `TtsView`

## POST /settings/tts/download

Body `{ voice: <one of OFFERED_VOICES ids> }` (400 otherwise). Starts the download in the
background (one at a time; a second request while downloading is a no-op). 200 `TtsView` with
`downloading`. Failures show in the next view's status as `failed`-free message "The voice download
failed: …" with Download offered again.

## POST /tts/speak

Body `SpeakRequest`. 200 `audio/wav` bytes (cached by text, voice and speed); 400
`invalid_request` (bad body or text empty/too long after cleaning); 503 `tts_failed`.

## PUT /settings/stt (changed)

Body is now `SttSettingsPatch` (any subset); only the given keys are written.

## GET /sessions/:id/audio/:file

`file` = `answer-<n>.<webm|ogg|m4a|wav>`. 200 with the bytes and the MIME type of the extension;
404 `not_found` for an unknown session, a bad name or a missing file.

## GET /audio → 200 `SavedAudio`

## DELETE /audio → 200 `{ deleted, sessions, skipped }`

Deletes every non-running session's `audio/` folder and removes `audio` from its delivery entries.

## Attempts (changed)

`GET /questions/:id/attempts`: each attempt adds `recordings`.

## SessionView / PracticeSetup (changed)

`setup.interviewerVoice` (also read back from the file).
