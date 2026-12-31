# Research: Coach dictation

## R1. Which transcription path does a coach message use?

- **Decision**: the existing `POST /api/stt/transcribe` (016, used by the Settings microphone test), through a `localTranscriber` passed into the voice hook.
- **Rationale**: it runs the same STT runtime and sidecar on 127.0.0.1, returns the transcript, and keeps no audio, which matches "audio is never kept" for coach messages. No new server code, no second STT path.
- **Alternatives**: a new `/api/coach/conversations/:id/recordings` route (rejected: needs a conversation before the first message and would store audio with nothing to replay it); reusing the session recordings route (rejected: tied to a practice session).

## R2. How is the voice panel reused without copying it?

- **Decision**: inject the transcriber and the wording (`transcribe`, `copy`, `orType`) into `useVoiceAnswer` / `VoicePanel`; live screen behavior and words unchanged by default.
- **Alternatives**: a coach-only panel (rejected: duplicate state machine, against "do not build a second STT path"); a `kind: 'session' | 'coach'` flag (rejected: the module would know about the coach).

## R3. Where do the mode and the draft live?

- **Decision**: in the Coach screen component, above the input; the draft is keyed by conversation, mode and subject so a new conversation starts from its starter, as before.
- **Rationale**: the input unmounts its typed box in voice modes; the draft must outlive that (FR-010). `useApi` keeps the screen mounted on reload, so the mode survives conversation switches (FR-002).

## R4. Hands-free turn and read aloud

- **Decision**: `turnKey` = the number of saved messages; `canRecord` is false while a reply streams; `speaking` = a reply is being read aloud; `beforeRecord` stops reading. `useReadAloud` moves from `Chat` up to the screen so both share one handle.
- **Rationale**: the 016 hook already listens once per turn and waits for `speaking`; the coach only maps its own signals onto it.

## R5. Sharing the choice control

- **Decision**: move `ChoiceGroup` from `practice/` to `ui/`, and add `voiceChoices(stt)` to the voice module.
- **Rationale**: constitution VIII forbids coach importing practice internals; the "Checking…/Unavailable" mapping was already written twice.
