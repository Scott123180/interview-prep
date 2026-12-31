# Tasks: Coach dictation

**Input**: design documents in `specs/027-coach-dictation/` (plan.md, spec.md, research.md,
data-model.md, contracts/ui.md, quickstart.md)

**Tests**: TDD is required by the constitution: in every phase the test tasks come first and must
fail before the implementation tasks that follow. E2E tasks are headless Playwright specs.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [x] T001 Move `apps/web/src/practice/ChoiceGroup.tsx` to `apps/web/src/ui/ChoiceGroup.tsx` and update its imports in `apps/web/src/practice/SetupForm.tsx`, `apps/web/src/practice/LiveSessionScreen.tsx`, `apps/web/src/practice/PracticeFor.tsx` (no behavior change; existing tests stay green)

## Phase 2: Foundational (voice module generalised, live screen unchanged)

- [x] T002 [P] Tests in `apps/web/src/voice/VoicePanel.test.tsx`: an injected `transcribe` is called with the recording's blob and mime and its transcript opens the review; `onSend` gets `undefined` as recording id when the take has none; custom `copy` replaces the mic label, region name, Send label and idle text; a refused microphone names the given `orType`
- [x] T003 [P] Tests in `apps/web/src/voice/availability.test.ts`: `voiceChoices` marks the voice choices "Checking…" while checking, "Unavailable" when unavailable, none when available; Typing never unavailable
- [x] T004 Implement `VoiceTake` (data-model.md VoiceTake.id, VoiceTake.transcript) in `apps/web/src/voice/voiceState.ts`; the `transcribe` and `orType` options in `apps/web/src/voice/useVoiceAnswer.ts`; `sessionTranscriber` and `localTranscriber` in `apps/web/src/voice/api.ts`; `copy` in `apps/web/src/voice/VoicePanel.tsx`; `voiceChoices` in `apps/web/src/voice/availability.ts`; exports in `apps/web/src/voice/index.ts`
- [x] T005 Use `sessionTranscriber(view.id)` and `voiceChoices` in `apps/web/src/practice/LiveSessionScreen.tsx`, and `voiceChoices` in `apps/web/src/practice/SetupForm.tsx`; update the existing VoicePanel test setup to pass a transcriber

## Phase 3: User Story 1 - Talk to the coach with push to talk (P1) MVP

**Goal**: dictate a coach message with review before sending. **Independent test**: with speech to text ready, record, edit, send; the reply streams in.

- [x] T006 [P] [US1] Tests in `apps/web/src/coach/messageMode.test.ts`: `defaultMessageMode` (ready and no starter → push to talk; starter → typing; checking or unavailable → typing; data-model.md MessageMode); `blockedReason` order (no library, needs subject, loading, missing subject, replying) and wording from contracts/ui.md
- [x] T007 [P] [US1] Tests in `apps/web/src/coach/CoachDictation.test.tsx`: with `/api/settings/stt` ready, Ask mode opens on Push to talk with the mic "Talk to the coach" and no typed box; record (fake recorder), the transcript from `/api/stt/transcribe` opens for review, edited text is sent as the message body; the privacy line "Your voice is transcribed on this computer; only the text you send goes to the coach." shows in voice modes; no Delivery block or time to start is shown; a refused microphone says "Or choose Typing under Message by."; while the reply streams the mic is disabled with "The coach is replying…" and Stop is shown
- [x] T008 [US1] Implement `apps/web/src/coach/messageMode.ts`
- [x] T009 [US1] Implement `apps/web/src/coach/MessageInput.tsx` (Message by choice, privacy line, VoicePanel with coach copy and `localTranscriber`, typed form, Stop) and wire it in `apps/web/src/coach/CoachScreen.tsx` in place of `Composer`
- [x] T010 [US1] E2E in `e2e/coach.spec.ts`: push to talk journey with the fake microphone and fake STT: record, review, edit, Send, the reply appears and the message is listed as "You"; axe check; 360 px has no horizontal scroll

## Phase 4: User Story 2 - Keep typing, and switch freely (P1)

**Goal**: typing unchanged, nothing lost on a switch. **Independent test**: draft kept across switches; transcript carried into Typing.

- [x] T011 [P] [US2] Tests in `apps/web/src/coach/messageMode.test.ts` for `withTranscript` (empty draft → transcript; draft → draft + space + transcript; blank transcript → draft)
- [x] T012 [P] [US2] Tests in `apps/web/src/coach/CoachDictation.test.tsx`: a typed draft survives Push to talk and back; a transcript in review moves into the typed box on Typing and nothing is sent; a prefilled starter opens on Typing; typing while checking keeps Typing when it reports ready
- [x] T013 [US2] Implement the keyed draft (data-model.md Draft.key, Draft.text) and the wanted mode in `apps/web/src/coach/useComposer.ts` (used by `apps/web/src/coach/CoachScreen.tsx`), `withTranscript` in `apps/web/src/coach/messageMode.ts`, and the review-to-typing hand-over in `apps/web/src/coach/MessageInput.tsx`
- [x] T014 [US2] Update existing E2E that type to the coach to choose Typing first (`e2e/coach.spec.ts`), and extend the voice journey with a switch to Typing carrying the transcript

## Phase 5: User Story 3 - Hands-free conversation (P2)

**Goal**: listening starts by itself each coach turn. **Independent test**: fake recorder starts without a press; countdown sends.

- [x] T015 [P] [US3] Tests in `apps/web/src/coach/CoachDictation.test.tsx`: choosing Hands-free starts recording without a press when the coach is not replying; after transcription "Sending in 5…" counts down and sends; it does not start while a reply streams; it waits while a reply is read aloud; pressing the mic while a reply is read aloud stops the reading before recording (FR-008)
- [x] T016 [US3] Lift `useReadAloud` from `apps/web/src/coach/Chat.tsx` to `apps/web/src/coach/CoachScreen.tsx`, pass `speaking` and `beforeRecord` (stop reading) and `turnKey` (message count) to the voice input in `apps/web/src/coach/MessageInput.tsx`

## Phase 6: User Story 4 - Speech to text not available (P2)

**Goal**: honest fallback to typing. **Independent test**: unavailable STT shows reason, link, typed box.

- [x] T017 [P] [US4] Tests in `apps/web/src/coach/CoachDictation.test.tsx`: while checking the voice choices read "Checking…" and the typed box shows; unavailable shows "Unavailable", the reason and a Settings link to `/settings#speech-title`
- [x] T018 [US4] Implement the hint and fallback in `apps/web/src/coach/MessageInput.tsx` (via `voiceChoices` and `effectiveMode`)

## Phase 7: Polish & cross-cutting

- [x] T019 [P] Gate screenshot `coach-voice` in `e2e/screenshots/screens.ts`: Coach in Ask mode with a transcript in review (fake microphone and STT)
- [x] T020 [P] Styles for the coach voice input in `apps/web/src/styles/base.css` (fits 360 px)
- [x] T021 [P] `docs/architecture.md`: coach dictation paragraph (transcriber injection, `/api/stt/transcribe`, no audio kept)
- [x] T022 Run `npm run test:all`: green, zero skips, under 300 s

## Dependencies

- T001 → T004/T005 (imports); T002–T003 → T004 → T005.
- Phase 2 → US1 → US2 (draft lives beside the input) → US3, US4 (independent of each other).
- Polish after the stories.

## Parallel examples

- T002 and T003 together; T006 and T007 together; T011 and T012 together; T019–T021 together.

## Implementation strategy

MVP = Phases 1–3 (push to talk to the coach). Then US2 (no lost words), US3, US4, polish, full suite.
