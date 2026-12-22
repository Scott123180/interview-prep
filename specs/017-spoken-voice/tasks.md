# Tasks: Spoken voice (017)

**Input**: specs/017-spoken-voice/ (plan.md, spec.md, research.md, data-model.md, contracts/)
**Tests**: required (constitution II, TDD): test tasks come first in each phase and must fail
before the implementation task that follows them. E2E is headless Playwright with the fake TTS.

## Phase 1: Setup

- [X] T001 Create the uv project `sidecars/tts/pyproject.toml` (package = false, requires-python ≥ 3.11, dep `piper-tts`, group `test` pytest, pytest `pythonpath = ["src"]`, `testpaths = ["tests"]`), `sidecars/tts/README.md`, `.gitignore` entry for `sidecars/tts/.venv`, and generate `sidecars/tts/uv.lock`
- [X] T002 [P] Add `config/tts.yaml` per contracts/files.md (data-model.md TtsSettings.interviewerVoice, TtsSettings.coachVoice, TtsSettings.speed, TtsSettings.voicesDir, TtsSettings.startAtLaunch)
- [X] T003 [P] Add `e2e/fixtures/tts-script.yaml` (fake voices en_US-lessac-medium and en_US-amy-medium, state ready) and a short WAV `e2e/fixtures/library/sessions/<fixture session>/audio/answer-1.wav` with its `delivery[].audio` entry in that session's front matter

## Phase 2: Foundational (blocks every story)

### TTS sidecar (Python)

- [X] T004 [P] Write failing pytest `sidecars/tts/tests/test_voices.py` and `test_engine.py`: voices listed only when both files exist (`.part` ignored), language from the JSON else the id; bad ids refused; engine loads lazily with a fake loader, keeps at most 3 voices (LRU), passes length_scale = 1/speed, returns WAV bytes, VoiceMissing for absent files, BadText for empty/over 1000 chars, loader errors → SynthesisFailed
- [X] T005 [P] Write failing pytest `sidecars/tts/tests/test_server.py` and `test_main.py`: `/health`, `/voices`, `/synthesize` 200 audio/wav, 400 bad_text (bad JSON, speed, id), 404 voice_missing, 500 failed, 404 unknown path, binds 127.0.0.1; missing piper → not_installed event and exit 3; listening line with the port
- [X] T006 Implement `sidecars/tts/src/tts_sidecar/{__init__,voices,engine,server,__main__}.py` per contracts/sidecar.md (credit open-language's Piper provider)

### Shared sidecar process module (server)

- [X] T007 Write failing tests `apps/server/src/sidecar/process.test.ts` (moved from stt/sidecar.test.ts, plus: a bytes response returns `bytes` and `contentType`, a JSON body is posted with its content type, failure constructors are the injected ones) and `managed.test.ts` (ensure launches once for concurrent callers, relaunches when the key changes, a process exit records the crash and clears the handle, stop waits for exit)
- [X] T008 Implement `apps/server/src/sidecar/{process,managed,probe,index}.ts` (launcher with injected failures, request returning json or bytes, managed lifecycle, uv/venv/package probes) and rewire `apps/server/src/stt/{sidecar,local,probe}.ts` onto it with the existing STT tests green

### Shared schemas

- [X] T009 [P] Write failing tests `packages/shared/src/speech.test.ts` (speakableText strips markup and URLs; splitSentences; long pieces cut at a comma or space under 400 chars; takeSentences returns only complete sentences and the new offset, handles quotes and abbreviations like "e.g.") and `packages/shared/src/tts.test.ts` (settings schema and patch, voice id rule, speed range and step, SpeakRequest text limits, status/view parse; data-model.md TtsSettings.speed, TtsSettings.interviewerVoice, SpeakRequest.text, TtsStatus.state)
- [X] T010 Implement `packages/shared/src/speech.ts`, `tts.ts` (data-model.md TtsSettings.*, TtsSettingsPatch, OFFERED_VOICES, InstalledVoice.*, TtsStatus.*, RoleVoice, TtsView, SpeakRequest.text, SpeakRequest.role, SavedAudio.*), `SttSettingsPatchSchema` in `stt.ts`, `tts_failed` in `api.ts`, re-exports in `index.ts`

### Server TTS module

- [X] T011 [P] Write failing tests `apps/server/src/tts/settings.test.ts` (defaults + personal overlay, invalid field reported, patch save writes only given keys and keeps comments, `~` expanded) and `voices.test.ts` (scan, labels, english flag, resolution rules of research R6 including explicit missing voice)
- [X] T012 [P] Write failing tests `apps/server/src/tts/download.test.ts` (fake fetch: json then onnx into `.part` and renamed; progress callback; HTTP error or broken stream removes both files; only offered ids) and `cache.test.ts` (key by voice, speed, text; hit returns bytes; write is atomic; prune oldest above the cap)
- [X] T013 [P] Write failing tests `apps/server/src/tts/local.test.ts` with a fake launcher and probe (not installed with command without starting; synthesize starts the sidecar, posts JSON, returns WAV bytes; 404 → voice_missing, 400 → bad_text, 500 → failed; process exit → crashed then restart on next use; one synthesis at a time; restart; status running → ready) and `fake.test.ts` (scripted voices and state, silent WAV duration by words, scripted failure, download adds the voice)
- [X] T014 Write failing tests `apps/server/src/tts/runtime.test.ts`: provider choice by TTS_PROVIDER, view() with voices, offered (installed flags), roles and status (no_voice when no English voice and both auto; available), save(patch) stops the sidecar when voicesDir changes, speak(role) resolves the voice and speed, cleans the text, uses the cache, refuses bad text, maps a missing role voice to voice_missing / no_voice; download in background with status downloading
- [X] T015 Implement `apps/server/src/tts/{failures,provider,settings,voices,download,cache,wav,local,fake,runtime,index}.ts` (data-model.md InstalledVoice.id, InstalledVoice.language, InstalledVoice.label, InstalledVoice.english, RoleVoice, TtsSettings.voicesDir; data-model.md TtsStatus.state, TtsStatus.available, TtsStatus.roles, TtsStatus.download, TtsFailure kinds)
- [X] T016 Write failing route tests `apps/server/src/routes/tts.test.ts` (GET/PUT patch, restart, download validation, speak 200 audio/wav, 400, 503 tts_failed) and extend `routes/stt.test.ts` (PUT accepts a patch and keeps other keys); implement `apps/server/src/routes/tts.ts`, patch support in `routes/stt.ts` + `stt/runtime.ts`, wire `tts` in `apps/server/src/app.ts` and `apps/server/src/index.ts` (start at launch, close on exit)

### Web speech module

- [X] T017 [P] Write failing tests `apps/web/src/speech/queue.test.ts` with a fake output and fake fetcher: plays items in order while fetching ahead; stop() ends playback and drops the rest; a new speak replaces the queue; a fetch failure reports the message and stops; a blocked autoplay reports blocked; `onIdle` fires after the last item
- [X] T018 Implement `apps/web/src/speech/{output,queue,api,availability,useSpeech,testing,index}.ts` (one shared audio element with `data-started`/`data-ended` counters, context seam like RecorderContext)

**Checkpoint**: sidecar, server module and playback core tested.

## Phase 3: User Story 1 — Hear the interviewer (P1)

- [X] T019 [P] [US1] Write failing tests `apps/web/src/speech/useInterviewerVoice.test.tsx`: complete sentences are queued while streaming, the remainder when the turn ends; turns present at mount are not spoken; off → nothing queued and stop; replay speaks the last interviewer turn; failure state
- [X] T020 [P] [US1] Write failing tests in `apps/web/src/practice/LiveSessionScreen.test.tsx` and `apps/web/src/voice/VoicePanel.test.tsx`: the Interviewer voice region (switch, Replay, Stop speaking, Hide/Show text with "Text hidden"); a failure shows the text again with Try again; pressing the mic calls beforeRecord (stop) before the recorder starts; hands-free waits with "The interviewer is speaking…" until playback ends; Replay disabled while recording; Pause, End and unmount stop playback (FR-017)
- [X] T021 [P] [US1] Write failing tests for Practice's "Interviewer voice" checkbox in `apps/web/src/practice/PracticeScreen.test.tsx` (default on when available, disabled with the reason otherwise, sent as `interviewerVoice`) and front matter round trip in `packages/shared/src/sessionFile.test.ts` / `apps/server/src/practice/liveSession.test.ts` (data-model.md PracticeSetup.interviewerVoice)
- [X] T022 [US1] Implement `interviewerVoice` (data-model.md PracticeSetup.interviewerVoice) in `packages/shared/src/practiceApi.ts`, `sessionFile.ts`, `apps/server/src/practice/liveSession.ts`, `sessionView.ts`; the checkbox in `apps/web/src/practice/SetupForm.tsx`
- [X] T023 [US1] Implement `apps/web/src/speech/useInterviewerVoice.ts`, `InterviewerVoice.tsx`; `beforeRecord` in `apps/web/src/voice/useVoiceAnswer.ts`/`VoicePanel.tsx`; hidden text in `apps/web/src/practice/Conversation.tsx`; wire everything in `LiveSessionScreen.tsx` (stop on pause, end, unmount)
- [X] T024 [US1] Write the headless journey `e2e/spoken-voice.spec.ts` › voice-on interview: the first question plays (shared audio element's ended counter), Replay plays again, Hide interviewer text shows "Text hidden"; an axe check (no serious/critical) and no sideways scroll at 360 px on the live screen with the voice region (FR-023); add `TTS_PROVIDER=fake`, `TTS_FAKE_SCRIPT`, a temp `XDG_CACHE_HOME` and `--autoplay-policy=no-user-gesture-required` in `e2e/support/servers.ts`

## Phase 4: User Story 2 — Voices in Settings (P1)

- [X] T025 [P] [US2] Write failing tests `apps/web/src/settings/VoicesSection.test.tsx`: not installed shows the command and Copy; no voice shows Download voice with the offered voices and size, pressing it posts the voice and shows progress; role selects list Automatic (resolved) and installed voices and save a patch; speed slider saves; Test voice speaks with the role; role problems shown
- [X] T026 [US2] Implement `apps/web/src/settings/VoicesSection.tsx`, add it to `SettingsScreen.tsx`, and the Voices row in `AiSection.tsx` (status text, link to `#voices-title`) with its test in `AiSection.test.tsx`

## Phase 5: User Story 3 — Listen to feedback (P2)

- [X] T027 [P] [US3] Write failing tests `apps/web/src/speech/spokenSummary.test.ts` (sentences from a fixture report; ties; one dimension; same output every time) and `apps/web/src/speech/ListenToFeedback.test.tsx` (plays with the coach role, Stop, progress n of N, shows the text, disabled with a Settings link when unavailable)
- [X] T028 [US3] Implement `apps/web/src/speech/spokenSummary.ts`, `ListenToFeedback.tsx`; place it in `apps/web/src/feedback/FeedbackScreen.tsx` under the signal panel
- [X] T029 [US3] Add the headless journey `e2e/spoken-voice.spec.ts` › Listen to feedback on the graded fixture report (playback observed, button reads Stop then back)

## Phase 6: User Story 4 — Replay kept answers (P2)

- [X] T030 [P] [US4] Write failing tests `apps/server/src/practice/audio.test.ts` (serve a saved file with its MIME; bad names, other folders and missing files 404) and `apps/server/src/history/attempts.test.ts` (recordings map entries to answer numbers and files; data-model.md Attempt.recordings)
- [X] T031 [P] [US4] Write failing tests `apps/web/src/speech/AnswerAudio.test.tsx` and extend `apps/web/src/history/SessionScreen.test.tsx`, `AttemptsCard.test.tsx`, `apps/web/src/feedback/QuestionReview.test.tsx`: a player only next to answers with a recording; error message when missing
- [X] T032 [US4] Implement `apps/server/src/practice/audio.ts` (serve), `GET /api/sessions/:id/audio/:file` in `apps/server/src/routes/audio.ts`, `recordings` (data-model.md Attempt.recordings) in `packages/shared/src/historyApi.ts` and `apps/server/src/history/attempts.ts`; `apps/web/src/speech/AnswerAudio.tsx` in `history/TranscriptSections.tsx`, `history/AttemptsCard.tsx`, `feedback/QuestionReview.tsx`
- [X] T033 [US4] Add the headless journey `e2e/spoken-voice.spec.ts` › History replay of the fixture recording (player present, plays to its end)

## Phase 7: User Story 5 — Privacy (P2)

- [X] T034 [P] [US5] Write failing tests in `apps/server/src/practice/audio.test.ts` (summary counts files, sessions, bytes; delete all removes `audio/` and the `audio` keys, skips running sessions; data-model.md SavedAudio.recordings, SavedAudio.sessions, SavedAudio.bytes) and `apps/server/src/routes/audio.test.ts`
- [X] T035 [P] [US5] Write failing tests `apps/web/src/settings/PrivacySection.test.tsx` (keep audio saves a patch; count line; Delete all asks to confirm, cancel does nothing, confirm deletes and reports; local vs provider statement) and update `SpeechSection.test.tsx` (keep audio replaced by the Privacy link; saves are patches)
- [X] T036 [US5] Implement summary and delete all (data-model.md SavedAudio.recordings, SavedAudio.sessions, SavedAudio.bytes) in `apps/server/src/practice/audio.ts` + `service.ts`, `GET/DELETE /api/audio` in `routes/audio.ts`; `apps/web/src/settings/PrivacySection.tsx`; patch saves and the link in `SpeechSection.tsx`

## Phase 8: User Story 6 — Read aloud (P3)

- [X] T037 [P] [US6] Write failing tests `apps/web/src/speech/SpeakButton.test.tsx` and extend `apps/web/src/coach/CoachScreen.test.tsx`: Read aloud on finished coach replies only, Stop reading, a second reply replaces the first, hidden when unavailable
- [X] T038 [US6] Implement `apps/web/src/speech/SpeakButton.tsx` and use it in `apps/web/src/coach/Chat.tsx`

## Phase 9: Polish

- [X] T039 Add the tts pytest step to `scripts/test-all.mjs`, `scripts/smoke-tts.ts` and `npm run smoke:tts` in `package.json`
- [X] T040 [P] Extend `e2e/screenshots/screens.ts`: Settings voices and privacy, the live session with voice controls, History replay
- [X] T041 [P] Update `docs/architecture.md` (voice section: TTS sidecar, shared sidecar module, cache, saved audio routes) and `apps/server` README notes if any
- [X] T042 Run `npm run test:all`; fix anything red; record the duration

## Dependencies

- Phase 1 → Phase 2 (sidecar T004-T006 independent of T007-T018; T008 before T015; T010 before T011-T018).
- US1 needs T015-T018. US2 needs T015-T016, T018. US3 needs T018. US4 is independent of TTS (needs T010 for schemas only). US5 needs T016 (patch). US6 needs T018.
- E2E tasks (T024, T029, T033) need T003 and their story's implementation.

## Parallel examples

- T004/T005 (pytest) with T007 and T009.
- T011, T012, T013 together; T017 with them.
- US3, US4, US6 can proceed in parallel after Phase 2.

## Implementation strategy

MVP = Phase 2 + US1 + US2 (interviewer voice with set-up). Then US4/US5 (replay and privacy), US3,
US6, polish. Run only affected tests while working; the full suite at T042.

## Phase 10: Convergence

- [X] T043 Split `createTtsRuntime` (apps/server/src/tts/runtime.ts) and `createLocalTts` (apps/server/src/tts/local.ts) so the factory bodies stay short, or record the factory-closure pattern in plan Complexity Tracking per Constitution VIII (partial)
- [X] T044 Count running sessions holding saved audio in `GET /api/audio` (data-model.md SavedAudio) and say in the Delete all confirmation that their audio is kept, in apps/server/src/practice/audio.ts and apps/web/src/settings/PrivacySection.tsx per Edge case "delete while running" (partial)
- [X] T045 Log the Settings subtitle update in apps/web/src/shell/destinations.ts in docs/decisions.md per plan: Settings sections (unrequested)
