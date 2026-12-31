# Feature Specification: Coach dictation

**Feature Branch**: `027-coach-dictation`

**Created**: 2026-12-30

**Status**: Draft

**Input**: Roadmap feature 027 (M9 Polish): "Dictate to the coach with push to talk or hands free (reusing 016's speech to text), typing still available." Screen: `coach`.

## Source of the requirements

Your feedback after M8, logged in `docs/decisions.md` (source "M9 input"):

- **D-428**: "could I also, on the coach tab, dictate to the coach instead of needing to just type to the coach? I like speaking as it's faster. option to have typing is still good too."

Wireframe `coach`: the composer shows a microphone ("Talk to coach") next to "Or type to the coach"; the screen's purpose reads "Talk to your coach by voice or text." Feature 015 left the microphone out for a later milestone (D-224) and it was never added.

Patterns this feature follows:

- **016 voice answers**: speech to text runs locally (a sidecar on this computer); push to talk is hold or tap the mic, or Space outside text fields; the transcript opens for review (edit, Send, Re-record, Discard) before anything is sent; hands free listens by itself, stops after 3 s of silence and sends after a 5-second countdown that can be cancelled.
- **026 live answer polish (D-420, D-452)**: one input visible at a time for the chosen mode; voice choices read "Checking…" while speech to text is being checked and "Unavailable" when it cannot be used; typing in the box counts as choosing Typing.

## Clarifications

### Session 2026-12-30

- Q: Which "Message by" choice is selected when the Coach screen opens? → A: Push to talk when speech to text is ready and no suggested first message is prefilled; Typing otherwise (a prefilled suggestion stays visible). Same default as the practice setup's Answer by (016) and the request "I like speaking as it's faster" (FR-002).
- Q: Is the chosen mode remembered between visits to the Coach screen? → A: No; it holds while you stay on the screen (across conversations and modes) and is not saved, since there is no UI preference store and the files hold content only (FR-002).
- Q: In Hands-free, are the coach's replies read aloud automatically? → A: No; "Read aloud" stays a per-reply button (017). Hands-free waits while a reply is being read and listens again after it ends (FR-007).
- Q: Is a dictated message marked as spoken in the conversation or its file? → A: No; it is saved and shown exactly like a typed message, and the file format does not change (FR-012).
- Q: Where does the "Message by" choice sit? → A: At the top of the composer card, above the one visible input, as on the live screen; the privacy line shows under it while a voice mode is chosen (FR-001, FR-005).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Talk to the coach with push to talk (Priority: P1)

On the Coach screen I choose Push to talk, press the mic (or hold Space), say my question, stop, check the transcript, fix a word if needed, and send it. The coach answers as it does to a typed message.

**Why this priority**: This is the request: speaking is faster than typing.

**Independent Test**: Open Coach with speech to text ready, record with the mic, edit the transcript, send; the message appears as "You" in the conversation and the coach's reply streams in.

**Acceptance Scenarios**:

1. **Given** speech to text is ready and no suggested first message is prefilled, **When** I open Coach, **Then** "Message by" shows Push to talk chosen, the mic is visible, and no typed box is shown.
2. **Given** Push to talk, **When** I tap the mic, speak and tap it again, **Then** the status reads "Transcribing locally…" and then the transcript opens for review with Send, Re-record and Discard.
3. **Given** a transcript in review, **When** I edit it and press Send, **Then** the edited text is sent to the coach as my message, the conversation is saved as for a typed message, and the mic is ready again.
4. **Given** a transcript in review, **When** I press Discard, **Then** nothing is sent and the mic is ready again.
5. **Given** the coach is replying, **When** I look at the voice input, **Then** the mic is disabled with "The coach is replying…" and a Stop button stops the reply.

---

### User Story 2 - Keep typing, and switch freely (Priority: P1)

I can choose Typing at any time and type as before. A typed draft is not lost when I switch to a voice mode and back; a transcript in review moves into the typed box when I switch to Typing.

**Why this priority**: "option to have typing is still good too"; switching must never lose words.

**Independent Test**: Type a draft, switch to Push to talk and back, the draft is still there; record a transcript, switch to Typing, the transcript is in the box.

**Acceptance Scenarios**:

1. **Given** Typing, **When** I type and press Send (or Ctrl/Cmd+Enter), **Then** the message is sent as today.
2. **Given** a typed draft, **When** I switch to Push to talk and back to Typing, **Then** the draft is unchanged.
3. **Given** a transcript in review in a voice mode, **When** I switch to Typing, **Then** the typed box holds the transcript (after any earlier draft) and nothing was sent.
4. **Given** a suggested first message is prefilled (for example from Offers, a catch-up, a debrief or a prep link), **When** Coach opens, **Then** Typing is chosen so the suggestion is visible and can be sent as is.

---

### User Story 3 - Hands-free conversation (Priority: P2)

I choose Hands-free: the app listens whenever the coach is ready for my message, stops when I pause for 3 seconds, shows the transcript with a 5-second countdown, and sends it unless I cancel or edit.

**Why this priority**: A talk-through with the coach without touching the keyboard; less common than push to talk.

**Independent Test**: Choose Hands-free with a fake microphone; listening starts by itself, the transcript appears with "Sending in 5…", and it is sent.

**Acceptance Scenarios**:

1. **Given** Hands-free and the coach is not replying, **When** the mode is chosen (or a reply finishes), **Then** listening starts by itself, once per turn.
2. **Given** a hands-free transcript in review, **When** the countdown reaches zero, **Then** the message is sent; editing or "Cancel auto-send" stops the countdown.
3. **Given** a coach reply is being read aloud, **When** Hands-free would start listening, **Then** it waits until reading ends; pressing the mic stops the reading before recording.

---

### User Story 4 - Speech to text not available (Priority: P2)

When speech to text is still being checked or cannot be used, the voice choices say so and typing is used, with a link to set it up.

**Independent Test**: With speech to text failing, the voice choices read "Unavailable", the reason and a Settings link show, and the typed box is shown.

**Acceptance Scenarios**:

1. **Given** speech to text is being checked, **Then** the voice choices are disabled with "Checking…" and the typed box is shown.
2. **Given** speech to text is unavailable, **Then** the voice choices are disabled with "Unavailable", the reason is shown with a link to Settings, and the typed box is shown.
3. **Given** the microphone is refused or transcription fails, **Then** the message says what happened and points to Typing; a failed transcription can be tried again.

### Edge Cases

- No library folder, a debrief with no session picked, a conversation still loading, or a deleted subject: the mic is disabled with the same reason the typed box is disabled for.
- Switching to another conversation or mode drops a transcript in review; it is never sent to a different conversation.
- A transcript longer than the coach message limit (4,000 characters) is refused like a typed one; the transcript stays in review so it can be shortened.
- Nothing heard (empty transcript or a too-short recording): "Nothing was heard. Try again." and nothing is sent.
- A failed send keeps the transcript in review.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Coach composer MUST offer a "Message by" choice of Push to talk, Hands-free and Typing, and show only the chosen mode's input.
- **FR-002**: The default choice MUST be Push to talk when speech to text is ready and no suggested first message is prefilled; otherwise Typing. A choice you make holds while you stay on the Coach screen, across conversations and modes, except that a new conversation opened with a suggested first message opens on Typing (the suggestion must stay visible), after which the default applies again.
- **FR-003**: While speech to text is being checked the voice choices MUST be disabled and read "Checking…"; when it is unavailable they MUST read "Unavailable" with the reason and a link to Settings › Speech to text; Typing is then used.
- **FR-004**: Push to talk MUST work as in 016: hold to record and release to stop, or a short press to start and the next press to stop; Space held outside text fields and controls does the same; a recording time and level meter show while recording.
- **FR-005**: The recording MUST be transcribed by the local speech to text of 016; the audio MUST NOT be kept or sent anywhere but that local service, and only the text you send goes to the coach provider. While a voice mode is chosen, a line under the choice MUST say so.
- **FR-006**: The transcript MUST open for review and editing before sending, with Send, Re-record and Discard; Send sends the edited text as an ordinary coach message.
- **FR-007**: Hands-free MUST start listening by itself once per coach turn when the coach is ready for a message and nothing is being read aloud, stop after 3 s of silence, and send after a 5-second countdown that editing or "Cancel auto-send" stops.
- **FR-008**: Pressing the mic MUST stop any reply being read aloud before recording starts, and Read aloud MUST be disabled while a message is being recorded.
- **FR-009**: The voice input MUST be disabled, with the reason, whenever the typed box would be disabled, and while the coach is replying ("The coach is replying…"). A Stop button for the reply MUST be available in every mode.
- **FR-010**: A typed draft MUST survive switching modes; switching to Typing with a transcript in review MUST put the transcript into the typed box (after any earlier draft, separated by a space) and leave nothing sent. Typing in the box MUST count as choosing Typing.
- **FR-011**: Voice failures (microphone refused, transcription failed, nothing heard) MUST show a plain message; a failed transcription can be tried again; a microphone problem points to choosing Typing under Message by.
- **FR-012**: Coach messages MUST NOT show delivery metrics or time to start, and the conversation file format MUST NOT change.
- **FR-013**: The voice input MUST be keyboard and screen-reader accessible (labelled mic, status announced) and fit 360 px width.
- **FR-014**: The gate screenshots MUST include the coach with voice input.

### Key Entities

- **Message mode**: the chosen input for coach messages (Push to talk, Hands-free, Typing), held in the screen only; not saved.
- **Coach message**: unchanged; a dictated message is saved like a typed one.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A spoken question reaches the coach with at most three actions (start, stop, Send) in push to talk, and with none in hands-free.
- **SC-002**: Switching modes never loses typed or transcribed words (0 lost in the tests that switch with a draft or a transcript).
- **SC-003**: No audio leaves the computer: transcription requests go only to the local app, and no audio file is written for coach messages.
- **SC-004**: The full test suite stays green and under 5 minutes.

## Assumptions

- Speech to text setup, models and the sidecar are unchanged from 016 and 025; this feature only uses them.
- Reading coach replies aloud stays the per-reply "Read aloud" button (017); automatic reading in hands-free is out of scope.
- The mode choice is not remembered between visits to the Coach screen (there is no per-user UI preference store; the files hold content and data only).
