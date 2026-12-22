# Tasks: Voice answers (016)

**Input**: specs/016-voice-answers/ (plan.md, spec.md, research.md, data-model.md, contracts/)
**Tests**: required (constitution II, TDD): test tasks come first in each phase and must fail
before the implementation task that follows them. E2E is headless Playwright.

## Phase 1: Setup

- [X] T001 Create the uv project `sidecars/stt/pyproject.toml` (package = false, requires-python ≥ 3.11, deps faster-whisper + av<19, extra `cuda` nvidia-cublas/cuda-runtime/cudnn cu12, group `test` pytest, pytest `pythonpath = ["src"]`, `testpaths = ["tests"]`), `sidecars/stt/README.md` (setup and run), `.gitignore` entries for `sidecars/stt/.venv` and `__pycache__`, and generate `sidecars/stt/uv.lock`
- [X] T002 [P] Add `config/stt.yaml` and `config/fillers.yaml` per contracts/files.md (data-model.md SttSettings.*, Fillers.fillers)
- [X] T003 [P] Generate `sidecars/stt/fixtures/hello.wav` (espeak-ng, 16 kHz mono, ~3 s, contains "um" and "you know")

## Phase 2: Foundational (blocks every story)

### Sidecar (Python)

- [X] T004 [P] Write failing pytest `sidecars/stt/tests/test_engine.py`: auto device tries cuda float16 → int8_float16 → cpu int8 with a fake model factory; `cuda` device raises NoGpu instead of falling back; `cpu` goes straight to int8; lazy CUDA error on first transcribe reloads on CPU and retries (auto only); model not cached → DownloadNeeded; result maps text, duration, segments and words; model loads lazily (not in the constructor)
- [X] T005 [P] Write failing pytest `sidecars/stt/tests/test_server.py`: server on port 0 with a fake engine; `GET /health`; `POST /transcribe` returns JSON; empty body 400 bad_audio; DownloadNeeded 409; NoGpu 500; `POST /download` 202 then state idle; unknown path 404; binds 127.0.0.1
- [X] T006 [P] Write failing pytest `sidecars/stt/tests/test_main.py`: missing faster_whisper prints the not_installed event and exits 3; listening line printed with the port; preload is a no-op without nvidia packages
- [X] T007 Implement `sidecars/stt/src/stt_sidecar/preload.py` and `engine.py` (adapted from ~/git/speech-to-text with credit; contracts/sidecar.md)
- [X] T008 Implement `sidecars/stt/src/stt_sidecar/server.py` and `__main__.py` (handshake, stdin-EOF exit, lock)

### Shared schemas and delivery (TS)

- [X] T009 [P] Write failing tests `packages/shared/src/delivery.test.ts`: computeDelivery words from sent text, fillers whole-word/phrases first/counted once/case-insensitive, seconds = speaking span else duration, wpm, pauses ≥ 2 s, zero cases; summarizeDelivery totals (data-model.md DeliveryMetrics.*, DeliverySummary.*)
- [X] T010 [P] Write failing tests `packages/shared/src/stt.test.ts` and extend `sessionFile.test.ts`/`practiceApi.test.ts`: SttSettings defaults, Transcript, RecordingView, front matter `answer_by` and `delivery` (data-model.md DeliveryEntry.answer, DeliveryEntry.audio, SttSettings.model, SttSettings.device), TurnRequest.recording requires answer, files without the keys still parse
- [X] T011 Implement `packages/shared/src/delivery.ts`, `stt.ts` (data-model.md SttSettings.model, SttSettings.device, SttSettings.startAtLaunch, SttSettings.keepAudio, SttStatus.state, SttStatus.available, Transcript.words, Transcript.segments, RecordingView.id, RecordingView.delivery), changes in `practiceApi.ts`, `sessionFile.ts`, `api.ts` (`stt_failed`, `too_large` if absent) and re-exports in `index.ts`

### Server STT module

- [X] T012 [P] Write failing tests `apps/server/src/stt/settings.test.ts` (load defaults + personal overlay, invalid field reported and ignored, save keeps comments, fillers file) and `probe.test.ts` (installed: venv python + faster_whisper dir; uv lookup; HF cache path resolution with HF_HUB_CACHE/HF_HOME/XDG_CACHE_HOME; model cached when a snapshot has model.bin)
- [X] T013 [P] Write failing tests `apps/server/src/stt/sidecar.test.ts` spawning `apps/server/test-support/fake-sidecar.mjs`: handshake gives a port; request reaches it; exit code 3 → not_installed; no handshake within the limit → timeout; crash after start reported on `exited`; kill stops it
- [X] T014 [P] Write failing tests `apps/server/src/stt/local.test.ts` with a fake launcher: status not_installed (with command) / download_needed (size) / stopped without starting anything; transcribe starts the sidecar on first use and maps its health and answers; sidecar 409/500/400 → typed SttFailure; process exit → failed crashed and the next transcribe restarts; restart; download; one transcription at a time; timeout scales with bytes
- [X] T015 [P] Write failing tests `apps/server/src/stt/fake.test.ts` and `runtime.test.ts`: fake answers from a script in order (last repeats), scripted failure kinds; runtime picks fake with STT_PROVIDER=fake, view(), save() stops a running sidecar when model/device change, keepAudio(), fillers
- [X] T016 Implement (status per data-model.md SttStatus.state, SttStatus.command, SttStatus.downloadMb, SttStatus.available; failures per data-model.md SttFailure) `apps/server/src/stt/failures.ts`, `settings.ts`, `probe.ts`, `provider.ts`, `sidecar.ts`, `local.ts`, `fake.ts`, `runtime.ts`, `index.ts` and `apps/server/test-support/fake-sidecar.mjs`
- [X] T017 Write failing route tests `apps/server/src/routes/stt.test.ts` (GET/PUT settings, restart, download, POST /stt/transcribe with raw body, empty 400, over 25 MB 413, failure 503 stt_failed) then implement `apps/server/src/routes/stt.ts`; wire `stt` into `apps/server/src/app.ts` (AppDeps.stt) and `apps/server/src/index.ts` (start at launch, stop on exit)

**Checkpoint**: sidecar and STT module tested; nothing visible yet.

## Phase 3: User Story 1 — Push-to-talk answer (P1)

**Goal**: hold the mic, review, edit, send. **Independent test**: E2E journey in `e2e/voice.spec.ts`.

- [X] T018 [P] [US1] Write failing tests `apps/server/src/practice/recordings.test.ts`: recordAnswer transcribes through the fake STT and holds one pending recording (a new one replaces it); refused when not waiting for an answer / paused / ended; STT failure → 503 and nothing held; turn with `recording` id saves the answer; unknown id → 400 (contracts/api.md)
- [X] T019 [US1] Implement `recordAnswer` in `apps/server/src/practice/service.ts` and the pending recording in `liveSession.ts`; route `POST /sessions/:id/recordings` in `apps/server/src/routes/practice.ts` (raw body, 25 MB limit); TurnRequest.recording handled
- [X] T020 [P] [US1] Write failing tests `apps/web/src/voice/voiceState.test.ts` (idle → recording → transcribing → review → idle on send/discard; re-record; microphone blocked; STT failure keeps the recording and Try again re-posts the same recording; too short; nothing heard; 10-minute cap stops and transcribes)
- [X] T021 [P] [US1] Write failing tests `apps/web/src/voice/MicControl.test.tsx` (hold ≥ 400 ms stops on release; short press latches until next press; Space down/up when focus is outside text fields; Space ignored in the textarea; Enter on the button; aria-pressed and labels; disabled with reason) and `ReviewPanel.test.tsx` (edit, Send disabled when empty, Re-record, Discard) — built as `apps/web/src/voice/VoicePanel.test.tsx` (MicButton and ReviewPanel live in `VoicePanel.tsx`)
- [X] T022 [US1] Implement `apps/web/src/voice/recorder.ts` (Recorder interface, browser MediaRecorder + analyser level, injectable, 10-minute cap), `voiceState.ts`, `api.ts`, `useVoiceAnswer.ts`, `MicControl.tsx`, `ReviewPanel.tsx`, `index.ts` — `MicControl`/`ReviewPanel` are components inside `VoicePanel.tsx`; `availability.ts` and `testing.tsx` added
- [X] T023 [US1] Write failing test in `apps/web/src/practice/LiveSessionScreen.test.tsx` (voice panel with a fake recorder: record → review → edit → send posts `{ answer, recording }`; mic disabled with reason when STT unavailable; recording dropped when the session is paused or ended; typing still works) then wire the voice panel and the answer mode switch into `LiveSessionScreen.tsx`, remove the "Voice answers arrive in M5" badge from `AnswerBox.tsx`, add `apps/web/src/voice/AnswerModeSwitch.tsx` — the answer mode switch is `AnswerModeSwitch` inside `LiveSessionScreen.tsx` (reuses `ChoiceGroup`)
- [X] T024 [US1] Write the headless E2E `e2e/voice.spec.ts` (push-to-talk → review → edit → send → metrics shown → session file holds the edited answer and the delivery entry) with `e2e/fixtures/stt-script.yaml`; add Chromium fake media flags to `playwright.config.ts` and `playwright.screenshots.config.ts`, and `STT_PROVIDER`/`STT_FAKE_SCRIPT` to `e2e/support/servers.ts`

## Phase 4: User Story 2 — Delivery metrics (P1)

**Goal**: metrics after each answer, in the session file and summaries.

- [X] T025 [P] [US2] Write failing tests in `apps/server/src/practice/liveSession.test.ts`/`recordings.test.ts`: the sent answer's delivery entry (answer number, words/fillers from the edited text, seconds/pauses from timings) is saved in front matter and in the view; typed answers get none; `fileView` reads `delivery` and `answer_by` back (data-model.md DeliveryEntry.answer)
- [X] T026 [US2] Implement delivery in `apps/server/src/practice/liveSession.ts` (frontMatter `delivery`, `answer_by`), `sessionView.ts` (setupOf/fileView), using `computeDelivery` with `stt.fillers()`
- [X] T027 [P] [US2] Write failing tests `apps/web/src/voice/DeliveryPanel.test.tsx` (per-answer lines, filler breakdown, session totals; DeliverySummary card hidden without voice answers)
- [X] T028 [US2] Implement `apps/web/src/voice/DeliveryPanel.tsx` (DeliveryPanel + DeliverySummary); show it in `apps/web/src/practice/AnswerShapePanel.tsx` (review metrics recomputed on the edited text, last sent answer, session totals) and the Delivery card on the feedback report (`apps/web/src/feedback/FeedbackScreen.tsx` or `SessionFacts.tsx`) and the history session page (`apps/web/src/history/SessionScreen.tsx`), with tests in their existing test files

## Phase 5: User Story 3 — Settings › Speech to text (P1)

- [X] T029 [P] [US3] Write failing tests `apps/web/src/settings/SpeechSection.test.tsx`: status lines for each state (not installed with command and Copy, download needed with Download model, ready on GPU/CPU, failed), model/device/start/keep changes save and announce, Restart, Test microphone with a fake recorder shows "Heard: …", privacy statement; AI table speech row points to the section
- [X] T030 [US3] Implement (data-model.md SttSettings.startAtLaunch, SttSettings.keepAudio, SttStatus.state) `apps/web/src/settings/sttApi.ts`, `SpeechSection.tsx`, add it to `SettingsScreen.tsx`, change the speech row in `AiSection.tsx` — the client calls live in `apps/web/src/voice/api.ts` (exported from the voice index) instead of `settings/sttApi.ts`
- [X] T031 [US3] Add a second test to `e2e/voice.spec.ts` (not the serial settings project) with a Settings speech check (test mode status, change model, Test microphone shows the fake transcript)

## Phase 6: User Story 4 — Hands-free (P2)

- [X] T032 [P] [US4] Write failing tests `apps/web/src/voice/silence.test.ts` (calibration over 500 ms, speech threshold max(bg×3, 0.02), 3 s silence after speech ends, never ends before speech) and countdown tests in `voiceState.test.ts`/`useVoiceAnswer` (5 s countdown sends; Cancel keeps review; no auto-start while paused or the interviewer replies)
- [X] T033 [US4] Implement `apps/web/src/voice/silence.ts`, hands-free auto-start, auto-stop and countdown in `useVoiceAnswer.ts`/`voiceState.ts`/`ReviewPanel.tsx` 

## Phase 7: User Story 5 — Answer by, keep audio (P2)

- [X] T034 [P] [US5] Write failing tests: `apps/web/src/practice/SetupForm.test.tsx` (Answer by radios; voice disabled with reason and Settings link when unavailable; Push to talk default when available; sent in the setup) and `apps/server/src/practice/recordings.test.ts` (keep audio on writes `audio/answer-<n>.webm` and names it in the entry; off writes nothing; discarded/replaced recordings never written)
- [X] T035 [US5] Implement Answer by in `apps/web/src/practice/setupForm.ts`/`SetupForm.tsx` (PracticeSetup.answerBy) and audio saving in `apps/server/src/practice/store.ts` (`writeAudio`) and `liveSession.ts`

## Phase 8: Polish & cross-cutting

- [X] T036 Add the pytest step to `scripts/test-all.mjs` (uv lookup, clear failure when missing, pytest skipped tests counted as a failure like Vitest's) with a unit test for the uv lookup helper in `scripts/lib/test-all-lib.test.ts`
- [X] T037 [P] Add `scripts/smoke-stt.ts` and `npm run smoke:stt` in `package.json` (real local provider on `sidecars/stt/fixtures/hello.wav`, prints status, text, device and time)
- [X] T038 [P] Extend `e2e/screenshots/screens.ts` with the live session in review state and Settings › Speech to text
- [X] T039 [P] Update `docs/architecture.md` (voice module paragraph, sidecar, settings files, test commands) and `specs/006-text-mock-interview/contracts/files.md` cross-reference note
- [ ] T040 Run `npm run test:all`; fix anything slow or failing; zero skipped

## Dependencies

- Phase 1 → Phase 2 → US1 → US2 (needs the recording turn) ; US3 needs Phase 2 only; US4 needs US1;
  US5 needs US1 (setup) and Phase 2. Polish last.
- Within phases: tests (T004-T006, T009-T010, T012-T015, …) before their implementation tasks.

## Parallel examples

- Phase 2: T004, T005, T006, T009, T010, T012, T013, T014, T015 can be written in parallel.
- US1: T018, T020, T021 in parallel; US3 (T029-T030) can proceed alongside US1 after Phase 2.

## Implementation strategy

MVP = Phase 1-2 + US1 (push-to-talk end to end with the fake STT and the real sidecar). Then US2
(delivery), US3 (Settings), US4 (hands-free), US5 (answer by, keep audio), polish.
