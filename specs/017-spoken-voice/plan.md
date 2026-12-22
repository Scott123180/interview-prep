# Implementation Plan: Spoken voice

**Branch**: `017-spoken-voice` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

A second Python sidecar, `sidecars/tts/` (uv project, `piper-tts`, standard-library
`ThreadingHTTPServer` on 127.0.0.1, port 0 handshake and stdin-EOF exit exactly like 016's),
serves `GET /health`, `GET /voices` and `POST /synthesize` (JSON text + voice + speed in, WAV out).
Its pytest suite replaces `PiperVoice` with a fake and runs in `test:all`.

The server's sidecar process code moves out of `stt/` into a shared `apps/server/src/sidecar/`
module (launcher with injected failure constructors, request returning JSON or bytes, the managed
lifecycle — ensure, stop, crash watch — and the uv/venv probes); `stt/` keeps its public interface
and is rewired onto it. A new `apps/server/src/tts/` module owns text to speech behind a
`TtsProvider` interface (local Piper sidecar, `FakeTts` for tests and E2E): voice settings files
(`config/tts.yaml` + personal `tts.yaml`), installed-voice scan, role resolution ("auto"), the
on-press voice download (Node fetch of the two Piper files, `.part` then rename), a disk cache of
synthesized audio outside the library keyed by text + voice + speed, and typed `TtsFailure`s.
Routes: `GET/PUT /api/settings/tts`, `POST /api/settings/tts/restart|download`, `POST
/api/tts/speak` (audio/wav). Saved answer audio gets `GET /api/sessions/:id/audio/:file`, `GET
/api/audio` (summary) and `DELETE /api/audio` (delete all, through the practice module that owns
session files). `PUT /api/settings/stt` accepts a partial body so two Settings sections never
overwrite each other.

The web app gets a `speech/` module: one shared audio output (a single `<audio>` element; a new
playback replaces the old one), a sentence queue that fetches ahead while it plays, a hook for the
interviewer's streaming turns (complete sentences are queued as they arrive), the live "Interviewer
voice" region (on/off, Replay, Stop speaking, Hide/Show text), Read aloud on coach replies, Listen
to feedback (a deterministic `spokenSummary(report)`), `AnswerAudio` players on the History
session page, the report's per-question review and the attempts list, Settings › Voices and
Settings › Privacy, and the AI table's Voices row. The microphone is guarded: the voice answer hook
calls `beforeRecord` (stop playback) before it opens the microphone, and hands-free waits while the
interviewer is speaking.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM; Python ≥ 3.11 for the sidecars only

**Primary Dependencies**: existing stack (Hono, zod 4, yaml, React 19). TTS sidecar: `piper-tts`
(bundles espeak-ng data and onnxruntime); dependency group `test` (`pytest`). No new npm package.

**Storage**: `config/tts.yaml` (repo, read only) + personal `~/.config/interview-prep/tts.yaml`;
voices in `~/.local/share/piper-voices/` (setting `voices_dir`); synthesized audio cache in
`$XDG_CACHE_HOME/interview-prep/tts/` (default `~/.cache/...`, 100 MB cap, oldest first out);
session front matter adds `interviewer_voice`; delete-all edits `delivery[].audio`.

**Testing**: pytest (voice listing, engine with a fake loader, HTTP server, startup). Vitest:
shared sentence splitting and speakable text; server sidecar launcher (existing fake sidecar
script, bytes responses), tts settings, voice scan and resolution, download with a fake fetch,
cache, local provider with a fake launcher, fake provider, runtime, routes in-process, practice
audio (serve, summary, delete all), attempts recordings; web: speech queue with a fake output,
interviewer-voice hook, live voice controls and the recording guard, setup toggle, Voices and
Privacy sections, Read aloud, Listen to feedback, answer audio. E2E (headless, `TTS_PROVIDER=fake`):
voice-on interview (played, replay, hide text), History replay of a fixture recording, Listen to
feedback. Opt-in `npm run smoke:tts` with an installed voice.

**Target Platform**: local web app; server and sidecars on 127.0.0.1 (Linux/macOS)

**Project Type**: web application (npm workspaces) + two Python sidecars

**Performance Goals**: first sentence requested as soon as it completes in the stream; a warm
medium Piper voice synthesizes a sentence in well under a second on CPU; suite well under 300 s.

**Constraints**: audio and synthesis never leave the machine; the only network use is the voice
download on press; no real voice in tests; functions ≤ 30 lines except Complexity Tracking; 360 px.

**Scale/Scope**: 3 sidecar endpoints, 8 new API routes, 1 changed route, 6 touched screens (live,
Practice, feedback, History session, question attempts, Settings), coach chat.

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-259–D-263), plan decisions (D-264–D-272) logged | Pass |
| II. TDD, fast | pure sentence/summary/resolution code unit-tested; sidecar tests mock Piper; fake provider and fake output; pytest step in parallel | Pass |
| III. Headless E2E | fake TTS, autoplay flag in the headless Chromium args; three journeys | Pass |
| IV. Files are truth | settings YAML; voices are plain files; cache is rebuildable and outside the library; session front matter | Pass |
| V. Behind interfaces | `TtsProvider` (local, fake); typed failures; no cloud TTS, no fallback; Privacy states what leaves | Pass |
| VI. Suggestions | nothing inferred; summary is deterministic | Pass |
| VII. Simple UI | voice controls in one region; labels; polite status; 360 px | Pass |
| VIII. Small, modular | `sidecar/`, `tts/` expose `index.ts`; web `speech/` module | Pass |
| IX. Review | analyze, code-review, converge | Pass |

Post-design re-check: Pass.

## Project Structure

### Documentation (this feature)

```text
specs/017-spoken-voice/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/sidecar.md  contracts/api.md  contracts/files.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
sidecars/tts/
├── pyproject.toml  uv.lock  README.md
├── src/tts_sidecar/  __init__.py  __main__.py  voices.py  engine.py  server.py
├── tests/            conftest.py  test_voices.py  test_engine.py  test_server.py  test_main.py
config/tts.yaml
packages/shared/src/
├── tts.ts            TtsSettings(+Patch), TtsStatus, TtsView, InstalledVoice, OFFERED_VOICES, SpeakRequest, SavedAudio
├── speech.ts         speakableText, splitSentences, takeSentences (streaming), MAX_SPEAK_CHARS
├── practiceApi.ts    PracticeSetup.interviewerVoice
├── sessionFile.ts    interviewer_voice
├── historyApi.ts     Attempt.recordings
├── stt.ts            SttSettingsPatchSchema
└── api.ts            ApiErrorCodes + tts_failed
apps/server/src/sidecar/   process.ts (launcher, handle, request bytes) managed.ts (lifecycle) probe.ts (uv, venv, package) index.ts
apps/server/src/stt/       sidecar.ts (thin, STT failures) local.ts (uses managed) probe.ts (re-exports) runtime.ts (patch save)
apps/server/src/tts/
├── failures.ts  provider.ts  settings.ts  voices.ts (scan, offered, resolve)  download.ts
├── cache.ts     wav.ts (silent WAV for the fake)  local.ts  fake.ts  runtime.ts  index.ts
apps/server/src/practice/  audio.ts (serve, summary, delete all) service.ts store.ts liveSession.ts sessionView.ts
apps/server/src/history/   attempts.ts (recordings)
apps/server/src/routes/    tts.ts audio.ts stt.ts (partial PUT) app.ts index.ts
apps/web/src/speech/
├── output.ts         AudioOutput seam + browser implementation (one <audio>), context
├── queue.ts          SpeechQueue: fetch ahead, play in order, stop, events
├── api.ts            settings, speak, download, restart, saved audio
├── availability.ts   useTtsAvailability
├── useSpeech.ts      hook over the queue (speaking, index, total, error)
├── useInterviewerVoice.ts  streaming → sentences, replay, stop
├── InterviewerVoice.tsx    live region
├── SpeakButton.tsx   Read aloud / Stop reading
├── spokenSummary.ts  ListenToFeedback.tsx  AnswerAudio.tsx  testing.tsx  index.ts
apps/web/src/practice/     LiveSessionScreen (voice region, hide text, guard), Conversation (hidden text), SetupForm (Interviewer voice)
apps/web/src/voice/        useVoiceAnswer/VoicePanel: beforeRecord
apps/web/src/settings/     VoicesSection.tsx PrivacySection.tsx SpeechSection (keep audio → link) AiSection (Voices row)
apps/web/src/feedback/     ListenToFeedback in the report; AnswerAudio in QuestionReview
apps/web/src/history/      AnswerAudio in TranscriptSections and AttemptsCard
apps/web/src/coach/        Chat: Read aloud per finished coach reply
e2e/spoken-voice.spec.ts  e2e/fixtures/tts-script.yaml  e2e/fixtures/library/sessions/<fixture>/audio/answer-1.wav
e2e/support/servers.ts (TTS env, autoplay flag, cache dir)  e2e/screenshots/screens.ts
scripts/test-all.mjs (tts pytest step)  scripts/smoke-tts.ts  package.json  docs/architecture.md
```

**Structure Decision**: text to speech is its own server module (`tts/`) like `stt/`; both use the
new shared `sidecar/` module for processes, so there is one launcher and one lifecycle. Saved audio
belongs to the practice module, which owns session files. The web `speech/` module owns playback
so only one sound plays at a time across the live screen, coach, report and settings.

## Plan decisions (logged in docs/decisions.md)

- D-264: TTS sidecar protocol: `GET /health`, `GET /voices`, `POST /synthesize` (JSON in, `audio/wav`
  out), voices folder by `--voices-dir`, at most 3 loaded voices kept, one synthesis at a time;
  run as `sidecars/tts/.venv/bin/python -m tts_sidecar`; installed = the venv's `piper` package.
- D-265: sentence-by-sentence speech is done in the app: the browser cuts complete sentences out of
  the streaming text (`takeSentences`) and requests each one; the sidecar never streams.
- D-266: voice download by the app server (Node fetch from the Piper voices repository on Hugging
  Face, `<id>.onnx.json` then `<id>.onnx`, `.part` then rename, progress in the status), not by
  Python, so it works before the sidecar is installed.
- D-267: settings `config/tts.yaml`: interviewer and coach `auto`, speed 1.0 (0.7-1.3, step 0.1,
  sent as Piper `length_scale = 1 / speed`), voices folder `~/.local/share/piper-voices`, start at
  launch off; personal `tts.yaml` key by key; saves are patches (also for `stt.yaml`).
- D-268: cache of synthesized audio in `$XDG_CACHE_HOME/interview-prep/tts` (default
  `~/.cache/interview-prep/tts`), file name = SHA-256 of voice, speed and text, capped at 100 MB
  (oldest removed after a write); never in the library.
- D-269: one shared audio output in the browser (a single hidden `<audio>`): any new playback stops
  the current one; a blocked autoplay says "Press Replay to hear the interviewer".
- D-270: Practice "Interviewer voice" is a checkbox, on by default when voices are available,
  saved as `interviewer_voice` in the session front matter; the live switch starts from it and is
  page state, like Answer by (D-243).
- D-271: recording guard: `useVoiceAnswer` takes `beforeRecord()` (stop playback, synchronous) and
  calls it before the microphone opens; while speaking, hands-free counts as blocked ("The
  interviewer is speaking…"); Replay is disabled while recording.
- D-272: saved audio is served by `GET /api/sessions/:id/audio/answer-<n>.<webm|ogg|m4a|wav>` from
  the session's own folder; `DELETE /api/audio` deletes non-running sessions' `audio/` folders and
  rewrites their front matter without `audio` keys; attempts carry `recordings` (entry index and
  file); E2E checks History replay with a WAV fixture.

## Complexity Tracking

| Item | Why | Simpler alternative rejected because |
|------|-----|--------------------------------------|
| A second Python sidecar | Piper is Python; separate lifecycle from speech to text (D-259) | one combined sidecar would restart voices when the speech model changes and needs both installs |
| `SpeechQueue` coordinates fetch-ahead, ordered playback and cancellation (may exceed 30 lines) | one place owns playback state | spreading it over components leaks audio and races on Replay |
| Factory closures `createTtsRuntime`, `createLocalTts`, `createSavedAudio`, `useVoiceSettings` exceed 30 lines as a whole | the module pattern of `createSttRuntime` and `createLocalStt`: one closure holds the provider, cache and download state; each inner function stays short and the status logic is a separate pure function (`combineStatus`) | classes or module-level state would differ from the rest of the server and make tests share state |
| `useInterviewerVoice` tracks the streamed offset across renders | sentence-by-sentence speech while streaming | speaking only at the end of a turn delays the first word by the whole reply |
