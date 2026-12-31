---
description: "Tasks for 025 settings polish"
---

# Tasks: Settings polish

**Input**: `specs/025-settings-polish/` (spec, plan, research, data-model, contracts)

**Tests**: TDD (constitution II). In each phase the test tasks come first and must fail before the
code that makes them pass. E2E is headless Playwright against the fake providers.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Foundational (shared schemas and settings files)

- [x] T001 [P] Shared schema tests in `packages/shared/src/aiApi.test.ts`, `stt.test.ts`, `tts.test.ts`: `JobRow.defaultSetting` required; `SttStatus.download` optional `{receivedMb, totalMb}`; `SttView.defaults`; `TtsStatus.download.roles`; `TtsView.defaults` (data-model.md)
- [x] T002 Implement those schema changes in `packages/shared/src/aiApi.ts`, `stt.ts`, `tts.ts`
- [x] T003 [P] Tests in `apps/server/src/config/yamlSettings.test.ts` (new): `load` returns the defaults (repo file over built-in) beside the settings; `reset(file, keys)` removes only those keys, keeps comments and other keys, is a no-op without a file, refuses an invalid file with `SettingsFileError`
- [x] T004 Implement `load().defaults` and `reset` in `apps/server/src/config/yamlSettings.ts`; expose `resetSttSettings`, `resetTtsSettings` in `stt/settings.ts`, `tts/settings.ts`

**Checkpoint**: shared types and settings helpers ready.

---

## Phase 2: User Story 1 - The AI table fits the screen (P1)

**Independent test**: Settings at 1280, 1440, 360 px has no horizontal overflow; disabled provider choices are short with a hint.

- [x] T005 [P] [US1] Tests in `apps/web/src/settings/aiRows.test.ts`: disabled Gemini options are labeled "Gemini (agy)" and `providerHint` returns "Research runs on Claude only." / "Antigravity CLI not available." / undefined
- [x] T006 [P] [US1] Tests in `apps/web/src/settings/AiSection.test.tsx`: the table and its rows, headers and cells carry explicit table roles; each cell has its column label for the stacked layout; the research row shows the hint
- [x] T007 [US1] Implement short labels and `providerHint` in `aiRows.ts`, roles, `data-label`s and hints in `AiJobRow.tsx` and the speech/voice rows in `AiSection.tsx`
- [x] T008 [US1] CSS in `apps/web/src/styles/base.css`: fixed table layout with column shares and full-width selects at ≥ 48rem; container query stacking rows into labeled blocks below 48rem; remove the 44rem minimum
- [x] T009 [US1] E2E in `e2e/ai-settings.spec.ts`: at 1280, 1440 and 360 px the AI box and the page do not scroll sideways (scrollWidth ≤ clientWidth) and every row's Test model button is visible

---

## Phase 3: User Story 2 - Tests say what they test (P1)

- [x] T010 [P] [US2] Tests in `AiSection.test.tsx`: button "Test model" named "Test model for <job>"; explanation visible; pass reads "Passed: Claude · Opus 5.5 answered in 1.2 s"; failure "Failed: <message>"; "Test all models" announces "Tested N jobs: P passed, F failed."
- [x] T011 [P] [US2] Tests in `SpeechSection.test.tsx` and `VoicesSection.test.tsx`: Test microphone and voice-test hints visible; mic outcome "Passed: heard “…” in N.N s" / "Failed: nothing was heard…"; a voice test announces "Playing a sample in <Label>."
- [x] T012 [US2] Implement the wording in `AiJobRow.tsx`, `AiSection.tsx`, `SpeechSection.tsx`, `VoicesSection.tsx`
- [x] T013 [US2] Update `e2e/ai-settings.spec.ts` (Test model for Grader → "Passed: …") and `e2e/voice.spec.ts` (mic outcome "Passed: heard …")

---

## Phase 4: User Story 3 - Picking a voice gets it, English only (P1)

- [x] T014 [P] [US3] Tests in `apps/server/src/tts/voices.test.ts`: a picked installed non-English voice resolves to null with "isn't an English voice" message; automatic never picks non-English (kept); no-voice message says "Pick a voice in Settings › Voices to download it."
- [x] T015 [P] [US3] Tests in `apps/server/src/tts/runtime.test.ts` with the fake provider and a controllable download: `view().voices` lists English only; `save({interviewerVoice: <offered not installed>})` starts the download with `roles: ['interviewer']`, saves other keys at once and saves the voice only after success; a failed download saves nothing for the role and reports the error; the same voice picked for the coach joins (`roles` both); a different voice while downloading throws `DownloadRunningError`
- [x] T016 [US3] Implement English-only resolution and messages in `apps/server/src/tts/voices.ts`; pick-to-download, waiting roles and `DownloadRunningError` in `apps/server/src/tts/runtime.ts`
- [x] T017 [P] [US3] Route tests in `apps/server/src/routes/tts.test.ts`: PUT with a not-installed offered voice answers 200 with `status.download.roles`; a second, different voice answers 409 `download_running`
- [x] T018 [US3] Implement the 409 in `apps/server/src/routes/tts.ts`
- [x] T019 [P] [US3] Tests in `VoicesSection.test.tsx`: no "Voice to download" control; role selects list Automatic, installed English voices and "<Label> · download, about 63 MB"; while downloading the waiting select shows the pending voice with a progress bar "Interviewer voice download" and "Downloading … X of Y MB", other not-installed options disabled; the pick announcement
- [x] T020 [US3] Implement in `VoicesSection.tsx` (remove `DownloadVoice`, new role options, pending value, `DownloadProgress` component in `apps/web/src/settings/DownloadProgress.tsx`)
- [x] T021 [US3] Update the no-voice wording everywhere it is repeated: `apps/server/src/tts/runtime.ts` status message ("No English voice is installed. Pick a voice below to download it."), `apps/web/src/speech/fixtures.ts`, and the tests that quote it
- [x] T022 [US3] E2E in `e2e/settings.spec.ts` (runs after every other spec): pick "Ryan … download" for the interviewer, the select ends on Ryan and `tts.yaml` holds `interviewer_voice: en_US-ryan-medium`; no serious axe violations in the Voices section (FR-029)

---

## Phase 5: User Story 4 - Restore defaults (P2)

- [x] T023 [P] [US4] Tests in `apps/server/src/ai/settings.test.ts`, `ai/runtime.test.ts`: `loadAiSettings` returns the defaults; rows carry `defaultSetting`; `resetJobSettings` removes every job override and keeps other content; `restoreDefaults()` returns a view with defaults
- [x] T024 [P] [US4] Tests in `stt/runtime.test.ts` and `tts/runtime.test.ts`: view `defaults`; `restoreDefaults()` resets only the restorable keys (keep-audio and voices folder kept), STT stops the engine when model or device changed, TTS clears waiting roles
- [x] T025 [US4] Implement `resetJobSettings`, defaults in `ai/settings.ts`, `ai/view.ts`, `ai/runtime.ts`; `restoreDefaults` and `defaults` in `stt/runtime.ts`, `tts/runtime.ts`
- [x] T026 [P] [US4] Route tests in `routes/ai.test.ts`, `stt.test.ts`, `tts.test.ts`: `POST …/restore-defaults` returns the view; an invalid personal file answers 409 `config_invalid`
- [x] T027 [US4] Implement the three routes in `routes/ai.ts`, `stt.ts`, `tts.ts`
- [x] T028 [P] [US4] Tests in `apps/web/src/settings/RestoreDefaults.test.tsx` (new): no changes → hint only; changes → button, confirmation listing "<label>: <current> → <default>", Cancel changes nothing, confirm calls restore once
- [x] T029 [US4] Implement `RestoreDefaults.tsx`; wire it into `AiSection.tsx` (changed jobs), `SpeechSection.tsx` (model, device, start at launch), `VoicesSection.tsx` (voices, speed, start at launch) with `restoreAi`, `restoreStt`, `restoreTts` clients; section tests cover the wiring
- [x] T030 [US4] E2E: `e2e/ai-settings.spec.ts` ends with Restore defaults → confirm → Grader back to Opus 5.5 and `ai.yaml` without job overrides; `e2e/settings.spec.ts` voices journey ends with Restore defaults → Automatic

---

## Phase 6: User Story 5 - Restart only when it helps; speech model progress (P2)

- [x] T031 [P] [US5] Tests in `apps/server/src/stt/probe.test.ts`: `downloadedBytes` sums regular files under the model folder (blobs, `.incomplete` included, symlinks skipped) and returns 0 when missing
- [x] T032 [P] [US5] Tests in `apps/server/src/stt/local.test.ts`: a downloading sidecar status carries `download: {receivedMb, totalMb}` capped at the total; the not-installed message says "press Check again"
- [x] T033 [US5] Implement `downloadedBytes` in `stt/probe.ts`, progress in `stt/local.ts`, wiring in `stt/runtime.ts`; the fake STT reports a download for the `downloading` state; TTS not-installed message says "Check again" (`tts/local.ts`); the failure messages in `stt/failures.ts` and `tts/failures.ts` name "Check again" (not installed) and "Restart speech to text" / "Restart voices" (crashed)
- [x] T034 [P] [US5] Tests in `SpeechSection.test.tsx` and `VoicesSection.test.tsx`: no Restart when ready; "Check again" when not installed; "Restart speech to text" / "Restart voices" with the hint when failed; speech progress bar "Speech model download" with "X of Y MB"
- [x] T035 [US5] Implement `EngineActions.tsx` and use it plus `DownloadProgress` in both sections

---

## Phase 7: Polish

- [x] T036 Gate screenshots in `e2e/screenshots/screens.ts`: `settings-ai` (the AI table at 1280 px) and the voices entry waits for the new role lists; update architecture.md (Voices: picking downloads; restore defaults; progress) and decision rows
- [x] T037 Run `npm run test:changed`, lint, typecheck; then `npm run test:all` (< 300 s, zero skipped)

## Dependencies

Phase 1 blocks all. US1–US5 are independent after Phase 1 except shared files (`AiSection.tsx`, `VoicesSection.tsx`, `SpeechSection.tsx`), so they run in order US1 → US2 → US3 → US4 → US5. Tests marked [P] in a phase can be written together.

## Phase 8: Convergence

- [x] T038 Name the voice by its label, not its file id, in the server's downloading status message ("Downloading Ryan (US English, medium)… X of Y MB") in `apps/server/src/tts/runtime.ts`, with a runtime test, per US3/AC3 (partial)
