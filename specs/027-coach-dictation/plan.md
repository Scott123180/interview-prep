# Implementation Plan: Coach dictation

**Branch**: `027-coach-dictation` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

Add a "Message by" choice (Push to talk, Hands-free, Typing) to the Coach composer and show one input at a time, reusing 016's voice panel and local speech to text unchanged on the server. The voice module's hook and panel are generalised in two small ways: the transcription call is passed in (live sessions keep `POST /api/sessions/:id/recordings`; the coach uses the existing `POST /api/stt/transcribe`, which keeps no audio), and the panel's wording can be set by the caller. The coach screen holds the chosen mode and the typed draft above the input, so switching never loses words. No server, shared-schema or file-format change.

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19, Node 22

**Primary Dependencies**: existing only: React Router, the `voice` module (016/026), the `speech` module's read aloud (017), `@interview-prep/shared`

**Storage**: none new; coach conversation files unchanged; no audio written for coach messages

**Testing**: Vitest + Testing Library (unit, with `fakeRecorder` and `stubFetch`), Playwright headless E2E with Chromium's fake microphone and `STT_PROVIDER=fake`

**Target Platform**: local web app (browser + local Node server)

**Project Type**: web application (`apps/web`, `apps/server`, `packages/shared`)

**Performance Goals**: transcription latency is 016's; no new work on the hot path

**Constraints**: audio only to 127.0.0.1 (the app server, then its local sidecar); one input visible at a time (D-420); 360 px width

**Scale/Scope**: one screen (Coach), one shared module generalised (voice), one shared UI component moved (ChoiceGroup)

## Constitution Check

| Principle | Status |
|-----------|--------|
| I. Spec-first | Spec, clarifications (D-453 to D-457) and this plan precede code |
| II. TDD, targeted, fast | Unit tests first for the pure helpers, the voice hook's injected transcriber and the coach input; one headless E2E journey; `npm run test:changed` while working |
| III. Headless E2E | Extends `e2e/coach.spec.ts` with a voice journey using the fake microphone and fake STT (no windows) |
| IV. Files are truth | No new data; the mode is screen state only (D-454) |
| V. AI behind interfaces | No new AI call; transcription goes through the existing STT runtime; the transcript is sent as an ordinary coach message |
| VI. Suggestions | Not affected |
| VII. Simple, accessible UI | One input at a time, labelled mic and status (`role=status`), 360 px checked in E2E |
| VIII. Modular code | Coach imports only `voice/index.ts`, `speech/index.ts` and the shared `ui/ChoiceGroup.tsx` (moved out of `practice/`, which coach may not import) |
| IX. Review | analyze, code review, converge as usual |

Result: PASS. Re-check after design: PASS (no new deviations).

## Design

### Voice module (`apps/web/src/voice/`)

- `voiceState.ts`: the review state holds a `VoiceTake` (`{ id?: string; transcript: Transcript }`), which a `RecordingView` satisfies; delivery stays computed in the panel from the transcript.
- `useVoiceAnswer.ts`: `sessionId` is replaced by `transcribe: Transcriber` (`(blob, mime) => Promise<Result<VoiceTake>>`); new optional `orType` names where Typing is chosen in a microphone problem (default "Or choose Typing under Answer by."). `onSend(text, recordingId?)`.
- `api.ts`: `sessionTranscriber(sessionId)` (the 016 upload, keeps audio by the keep-audio setting) and `localTranscriber` (the existing `/api/stt/transcribe`, keeps nothing).
- `VoicePanel.tsx`: optional `copy` (`region`, `start`, `send`, `pushIdle`, `handsFreeIdle`, `speaking`, `orType`) with the live screen's words as defaults; `onReview` stays (the coach uses it to carry a transcript into the typed box).
- `availability.ts`: `voiceChoices(stt)` builds the three choices with "Checking…" / "Unavailable" (now shared by Practice setup, the live screen and the coach).

### Coach module (`apps/web/src/coach/`)

- `messageMode.ts` (pure): `defaultMessageMode(available, hasStarter)`, `blockedReason({...})`, `withTranscript(draft, text)`.
- `MessageInput.tsx`: the composer card: "Message by" choice, privacy line in voice modes, then either the typed form (unchanged behavior: Send, Ctrl/Cmd+Enter, Stop) or the `VoicePanel` (coach wording, `localTranscriber`, `turnKey` = message count, `speaking` / `beforeRecord` from read aloud) plus a Stop button while the coach replies.
- `CoachScreen.tsx`: holds the wanted mode (screen state) and the typed draft keyed by conversation/mode/subject (initial value = the starter), lifts `useReadAloud` out of `Chat` so the input can wait for and stop reading.
- `Chat.tsx`: receives the read-aloud handle as a prop.

### Tests

- Unit: `messageMode.test.ts`; `VoicePanel.test.tsx` gains a case for an injected transcriber and custom wording; `CoachScreen.test.tsx` gains cases for the default mode (starter → Typing, ready → Push to talk), checking/unavailable, draft kept across a switch, transcript carried into Typing, dictated send body, disabled while replying, hands-free auto-start.
- E2E: `e2e/coach.spec.ts` gains a push-to-talk journey (record, review, edit, send, reply) and switching to Typing; existing journeys choose Typing where they type.
- Screenshot: `coach-voice` in `e2e/screenshots/screens.ts` (a transcript in review on the Coach screen).

## Project Structure

### Documentation (this feature)

```text
specs/027-coach-dictation/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui.md
└── tasks.md
```

### Source Code

```text
apps/web/src/
├── ui/ChoiceGroup.tsx            # moved from practice/ (shared by practice and coach)
├── voice/                        # api.ts, availability.ts, useVoiceAnswer.ts, VoicePanel.tsx, voiceState.ts, index.ts
├── coach/                        # CoachScreen.tsx, Chat.tsx, useCoachChat.ts, MessageInput.tsx, messageMode.ts, useComposer.ts (new)
└── practice/                     # LiveSessionScreen.tsx, SetupForm.tsx, PracticeFor.tsx: imports updated
e2e/coach.spec.ts, e2e/screenshots/screens.ts
```

**Structure Decision**: existing web app layout; no server change.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| `CoachScreen`'s `Coach` component grows past 30 lines (already ~45) | It wires the mode, the draft and read aloud between the chat and the input | Splitting the wiring into another hook would only move the same state; the new logic itself lives in `messageMode.ts` and `MessageInput.tsx` |
