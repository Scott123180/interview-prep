# Research: Spoken voice (017)

## R1. One sidecar or two

- **Decision**: a second sidecar `sidecars/tts/` (D-259), sharing the server-side process code with
  speech to text through a new `apps/server/src/sidecar/` module.
- **Rationale**: the speech-to-text process is restarted whenever its model or device changes; a
  combined process would cut off voices mid-sentence. Separate installs: someone can have voices
  without faster-whisper (and the reverse). The Python side is ~150 lines of standard library.
- **Alternatives**: an extra `/synthesize` endpoint in `sidecars/stt` (one venv with both
  faster-whisper and piper; shared restarts and failure states).

## R2. Piper usage (from `~/git/open-language/backend/app/services/tts/piper.py`, read only)

- `PiperVoice.load(<dir>/<id>.onnx)` reads `<id>.onnx.json` beside it; loading is lazy and kept.
- `voice.synthesize_wav(text, wave_file, syn_config=SynthesisConfig(length_scale=1/speed))` writes
  16-bit mono WAV at the voice's sample rate. Piper itself splits the text into sentences.
- A voice is installed when both files are present (`PiperVoiceInstallation.is_installed`).
- piper-tts ≥ 1.3 bundles espeak-ng data, so no system package is needed.
- Voice file URL pattern (open-language `run.sh`):
  `https://huggingface.co/rhasspy/piper-voices/resolve/main/<lang>/<lang_REGION>/<name>/<quality>/<id>.onnx[.json]`.

## R3. Streaming by sentence

- **Decision** (D-265): the browser keeps the streamed text of the current turn and an offset of
  what it has queued. `takeSentences(text, from)` returns the complete sentences after `from`
  (a sentence ends at `.`, `!` or `?` — optionally followed by a closing quote or bracket — then
  whitespace) and the new offset. Each sentence is requested at once; playback is in order. When
  the turn ends, the remainder of the final text is queued.
- **Rationale**: the interviewer's text already streams over NDJSON; synthesizing per sentence
  costs nothing extra and starts the first sentence early. No streaming protocol in the sidecar.
- **Long sentences**: `splitSentences` cuts any piece above 400 characters at the last comma or
  space before the limit. The speak API refuses text above 1,000 characters.

## R4. Speakable text

- `speakableText` removes Markdown emphasis (`*`, `_`, backticks), heading marks, square-bracket
  hints (`[add a metric]` keeps its words), URLs (replaced by "link") and collapses whitespace.
  Interviewer and coach text is plain prose; the coach's `<plan-change>` block never reaches the
  transcript (D-226).

## R5. Voice download

- **Decision** (D-266): the server downloads with `fetch` (injected in tests): first
  `<id>.onnx.json` then `<id>.onnx` into `<voices_dir>/<file>.part`, renamed when complete, both
  removed on any failure. Status `downloading` with bytes so far / total (from `content-length`).
  One download at a time. Offered voices: en_US-lessac-medium (default), en_US-ryan-medium,
  en_US-amy-medium (each about 63 MB).
- **Rationale**: no Python needed to get the first voice; plain files; matches D-244 (press only).

## R6. Role resolution ("auto")

- interviewer auto → `en_US-lessac-medium` if installed, else the first installed voice whose id
  starts with `en_` (sorted), else none ("No English voice installed").
- coach auto → the first installed English voice other than the interviewer's resolved voice
  (lessac preferred if the interviewer is not lessac), else the interviewer's voice, else none.
- an explicit id → that voice if installed, else problem "The <role> voice <id> isn't installed."
- Non-English voices (de, es, it on this computer) are listed and can be chosen by hand.

## R7. Cache

- **Decision** (D-268): `sha256(JSON.stringify([voice, speed, text]))`.wav in the cache dir;
  read on hit (touching the file's time), written atomically on miss; after a write, if the folder
  holds over 100 MB, the oldest files are removed until under 80 MB. Failures to cache are logged,
  never fatal. Fake provider output is cached too (the cache dir is a temp dir in tests and E2E).

## R8. Browser playback

- **Decision** (D-269): one `HTMLAudioElement` appended to `document.body` (no controls, hidden,
  `data-speech` with `data-started` and `data-ended` counters for E2E), wrapped as `AudioOutput.play
  (blob) → { done: Promise<'ended'|'stopped'> }`; a new `play` or `stop()` stops the current one.
  `play()` rejection with `NotAllowedError` becomes the "Press Replay" notice.
- E2E Chromium runs with `--autoplay-policy=no-user-gesture-required`; the fake TTS returns short
  silent WAVs (0.15 s + 0.03 s per word, at most 0.8 s) so `ended` fires quickly.

## R9. Microphone never records playback

- **Decision** (D-271): `useVoiceAnswer` options gain `beforeRecord`, called synchronously before
  `recorder.start` (push to talk, re-record, hands-free). The live screen passes `speech.stop`. In
  hands-free mode the `blocked` reason is "The interviewer is speaking…" while the turn is still
  being spoken, so the automatic start waits. Replay and Read aloud are disabled while recording.
  `echoCancellation` stays on as a second line of defence.

## R10. Saved audio

- Serve: `GET /api/sessions/:id/audio/:file` with the file name checked against
  `^answer-\d+\.(webm|ogg|m4a|wav)$`, the id against the entity id pattern; MIME by extension;
  `Cache-Control: no-store`; 404 `not_found` otherwise.
- Summary: walks `sessions/*/audio/` (count, bytes, sessions).
- Delete all (D-272): for each session folder not running: read `session.md`; if any delivery entry
  has `audio`, rewrite the file without those keys (same renderer, atomic); remove `audio/`.
  Running sessions are skipped and counted.
- Attempts: the nth "You" entry of a session is answer n (D-240); an attempt's `recordings` lists
  `{ entry, file }` for its entries whose delivery entry names a file.

## R11. Spoken summary

- **Decision** (D-260): `spokenSummary(report)` returns sentences: "Your feedback for this
  session." "Hiring signal: <label> at <level>." the summary's sentences; "Strongest: <name>, <s>
  out of 5." and "To work on: <name>, <s> out of 5." (highest and lowest score, first in rubric
  order on ties; one line when there is a single dimension); "First next step: <step>." Pure,
  in the web `speech/` module, tested with a fixture report.
