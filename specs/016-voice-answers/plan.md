# Implementation Plan: Voice answers

**Branch**: `016-voice-answers` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

A Python sidecar in `sidecars/stt/` (uv project, the only Python in the repo, as
docs/architecture.md says) serves speech to text on `127.0.0.1` with the standard library's
`ThreadingHTTPServer`: `GET /health`, `POST /download`, `POST /transcribe` (audio bytes in; text,
segments and word timings out). Its engine is adapted from `~/git/speech-to-text`
(`TranscriptionEngine`: CUDA float16 → int8_float16 → CPU int8, lazy CUDA-error retry on CPU, and
the ctypes preload of pip-installed `nvidia-*-cu12` libraries), loads its model lazily with
`local_files_only`, and downloads only on `POST /download`. Its pytest suite replaces the engine
and never loads a model.

A new server module `apps/server/src/stt/` owns speech to text behind an `SttProvider` interface
(constitution V): `createLocalStt` runs the sidecar as a managed child process (started on first
use or at app start per `start_at_launch`, restart on demand, port handshake on stdout, exits when
its stdin closes), probes installation and the model cache from files without running anything,
and turns every failure into a typed `SttFailure` (not installed with the setup command, download
needed, downloading, crashed, timeout, no GPU, bad audio). `createFakeStt` answers from a script
(`STT_PROVIDER=fake`, `STT_FAKE_SCRIPT`). `createSttRuntime` adds the settings files
(`config/stt.yaml` defaults + personal `stt.yaml`) and the filler list (`config/fillers.yaml`).

The practice module gains voice answers: `POST /api/sessions/:id/recordings` transcribes a
recording and holds it (in memory, the latest per session) until the turn that sends it
(`TurnRequest.recording`). The turn computes the delivery metrics from the sent text and the
recording's timings with the shared pure `computeDelivery`, writes the audio under
`sessions/<id>/audio/` only when "keep audio" is on, and saves the `delivery` list and `answer_by`
in the front matter. The web app gets a `voice/` module (recorder over MediaRecorder + Web Audio
level, silence detector, voice state reducer, mic control, review panel, delivery panel), wires it
into the live screen and the Practice "Answer by" choice, shows a Delivery summary on the feedback
report/session page, and a Settings "Speech to text" section.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM; Python ≥ 3.11 for the sidecar only
(system 3.14 on the developer machine)

**Primary Dependencies**: existing TS stack (Hono, zod 4, yaml, React 19). Sidecar:
`faster-whisper` (+ `av<19`, as the reference repo pins), optional extra `cuda`
(`nvidia-cublas-cu12`, `nvidia-cuda-runtime-cu12`, `nvidia-cudnn-cu12`), dependency group `test`
(`pytest`). No new npm dependency.

**Storage**: `config/stt.yaml`, `config/fillers.yaml` (repo, read only); personal
`~/.config/interview-prep/stt.yaml`; session front matter `answer_by`, `delivery`; optional
`sessions/<id>/audio/answer-<n>.webm`. Recordings in memory until sent.

**Testing**: pytest (sidecar engine with a fake model factory, HTTP server with a fake engine,
startup checks). Vitest shared: `computeDelivery`, `summarizeDelivery`, filler matching, schemas.
Server: settings files, install/cache probes, sidecar process manager against a small Node fake
sidecar script (real spawn, ~50 ms), local provider against a fake launcher, fake provider,
practice recordings + turn with delivery + keep audio, routes in-process. Web: silence detector,
voice reducer, MicControl (hold, tap, Space), ReviewPanel, hands-free countdown, Settings speech
section, Practice answer-by, Delivery summary. E2E: one headless journey with the fake STT and
Chromium's fake microphone. Opt-in `npm run smoke:stt` runs the real sidecar on a bundled WAV.

**Target Platform**: local web app, server and sidecar on 127.0.0.1 (Linux/macOS)

**Project Type**: web application (npm workspaces) + one Python sidecar

**Performance Goals**: sidecar starts (without a model) in about a second; transcription of a
1-minute answer under 10 s on GPU once loaded; the whole suite well under 300 s (pytest under 5 s).

**Constraints**: audio never leaves 127.0.0.1; no automatic model download; no real model or
microphone in tests; functions ≤ 30 lines except Complexity Tracking; 360 px; keyboard operable.

**Scale/Scope**: 3 sidecar endpoints, 6 new API routes, 1 changed screen (live), 3 touched screens
(Practice, Settings, feedback/session page), ~10 new server files, ~10 new web files.

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-240–D-244), plan decisions (D-245–D-254) logged | Pass |
| II. TDD, fast | pure metrics/silence/reducer unit-tested; sidecar tests mock the engine; fake process and fake STT; pytest counted in `test:all` | Pass |
| III. Headless E2E | Chromium fake media flags in the existing headless configs; one journey | Pass |
| IV. Files are truth | settings and fillers are YAML; delivery in session front matter; audio files only when allowed | Pass |
| V. Behind interfaces | `SttProvider` (local, fake); typed failures; no cloud STT, no fallback; audio only to 127.0.0.1; Settings states it | Pass |
| VI. Suggestions | nothing inferred is applied; the transcript is reviewed before sending | Pass |
| VII. Simple UI | Send answer stays the one primary action; mic labels and live state; Space and Enter; 360 px | Pass |
| VIII. Small, modular | `stt/` exposes `index.ts`; practice uses only it; web `voice/` module | Pass |
| IX. Review | analyze, code-review, converge | Pass |

Post-design re-check: Pass.

## Project Structure

### Documentation (this feature)

```text
specs/016-voice-answers/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/sidecar.md  contracts/api.md  contracts/files.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
sidecars/stt/
├── pyproject.toml  uv.lock  README.md  .python-version?
├── src/stt_sidecar/
│   ├── __main__.py      entry: preload, install check, args, serve, stdin watch
│   ├── preload.py       ctypes preload of nvidia-*-cu12 (credit: speech-to-text app.py)
│   ├── engine.py        TranscriptionEngine (credit: speech-to-text engine.py) + cache/download
│   └── server.py        ThreadingHTTPServer handlers, one transcription at a time
├── tests/               test_engine.py test_server.py test_main.py conftest.py
└── fixtures/hello.wav   short spoken WAV for smoke:stt
config/stt.yaml  config/fillers.yaml
packages/shared/src/
├── stt.ts               SttSettings, SttStatus, SttView, Transcript, RecordingView schemas
├── delivery.ts          DeliveryMetrics/Entry/Summary schemas, computeDelivery, summarizeDelivery, fillers
├── practiceApi.ts       AnswerBy; PracticeSetup.answerBy; SessionView.delivery; TurnRequest.recording
├── sessionFile.ts       answer_by, delivery in front matter
└── api.ts               ApiErrorCodes + stt_failed
apps/server/src/stt/
├── failures.ts          SttFailure kinds and messages (setup command)
├── settings.ts          load/save stt.yaml, fillers.yaml
├── probe.ts             installed? (venv python + faster_whisper), model cached? (HF cache)
├── sidecar.ts           launch: spawn, handshake, request, exit, kill (process seam)
├── local.ts             createLocalStt: state, ensure running, health, download, transcribe, restart
├── fake.ts              createFakeStt (+ script loading)
├── provider.ts          SttProvider interface
├── runtime.ts           createSttRuntime: provider choice, view, save, keepAudio, fillers
└── index.ts             public interface
apps/server/src/practice/ liveSession.ts (recording, delivery, audio), service.ts (recordAnswer), store.ts (writeAudio), sessionView.ts
apps/server/src/routes/stt.ts  routes/practice.ts  app.ts  index.ts
apps/server/test-support/fake-sidecar.mjs   Node stand-in for the sidecar (process tests)
apps/web/src/voice/
├── recorder.ts          Recorder interface + browser implementation (MediaRecorder, analyser)
├── silence.ts           silence detector (pure)
├── voiceState.ts        reducer: idle/recording/transcribing/review/countdown/error
├── useVoiceAnswer.ts    hook tying recorder, API and reducer
├── MicControl.tsx       mic button (hold/tap/Space/Enter), timer, level meter, state text
├── ReviewPanel.tsx      editable transcript, Send/Re-record/Discard, countdown + Cancel
├── AnswerModeSwitch.tsx Typing / Push to talk / Hands-free
├── DeliveryPanel.tsx    per-answer metrics + session totals; DeliverySummary for reports
├── api.ts  index.ts
apps/web/src/practice/   LiveSessionScreen, AnswerBox (mic badge removed), AnswerShapePanel, SetupForm/setupForm (answer by)
apps/web/src/settings/   SpeechSection.tsx, sttApi.ts, AiSection (speech row points to section)
apps/web/src/feedback/   Delivery summary on the report; history session page
e2e/voice.spec.ts  e2e/fixtures/stt-script.yaml  e2e/support/servers.ts  playwright configs
e2e/screenshots/screens.ts  scripts/test-all.mjs  scripts/smoke-stt.ts  package.json
docs/architecture.md     voice paragraph
```

**Structure Decision**: speech to text is its own server module (`stt/`) because it owns a
process and its settings; practice uses only its public interface. Delivery metrics are pure
shared code so the review panel (edited text) and the saved file agree exactly. The sidecar is
standalone Python copied and adapted from the reference repo, never imported across repos.

## Plan decisions (logged in docs/decisions.md)

- D-245: sidecar protocol (stdlib `ThreadingHTTPServer`, port 0 + handshake line, stdin-EOF exit,
  three endpoints, one transcription at a time).
- D-246: the server runs `sidecars/stt/.venv/bin/python -m stt_sidecar` directly (uv only to
  install); installed = that python + the `faster_whisper` package in the venv; setup command.
- D-247: settings: `config/stt.yaml` defaults (model `small`, device `auto`, start at launch off,
  keep audio off) + personal `stt.yaml`; Settings hints base for CPU-only computers.
- D-248: model cache probe in the server (Hugging Face hub cache folder); the sidecar loads with
  `local_files_only`; download only through `POST /download`.
- D-249: recordings: `POST /api/sessions/:id/recordings` transcribes and holds the latest
  recording per session in memory; the turn sends `{ answer, recording }`; audio written only
  with keep audio; Settings test uses `POST /api/stt/transcribe`, never kept.
- D-250: delivery definitions (speaking span, pace, pauses ≥ 2 s, whole-word fillers counted from
  the sent text, phrases first, "like" counted as configured).
- D-251: pytest runs in `test:all` as its own parallel step via `uv run --only-group test`;
  `smoke:stt` is opt-in with an espeak-generated WAV.
- D-252: E2E: Chromium fake media flags for all projects, `STT_PROVIDER=fake` with a script;
  hands-free covered by unit tests (the fake device's tone has no reliable silence).
- D-253: Delivery summary on the feedback report and the session page (one component); the AI
  table's speech row points to the new Speech to text section.
- D-254: push-to-talk hold vs tap: a press shorter than 400 ms latches recording until the next
  press; Space works anywhere except text fields and other controls.

## Complexity Tracking

| Item | Why | Simpler alternative rejected because |
|------|-----|--------------------------------------|
| A second language (Python sidecar) | faster-whisper is Python (D-001, architecture "Why TypeScript end to end") | No maintained JS port of faster-whisper with CUDA |
| A long-lived child process with a handshake | model load takes seconds; reloading per request would make each answer slow | spawning per transcription reloads the model every time |
| `useVoiceAnswer` coordinates recorder, timers and API (may exceed 30 lines) | one place owns the recording lifecycle and cleanup | splitting across components leaks media streams on unmount |
