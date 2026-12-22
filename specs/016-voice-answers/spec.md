# Feature Specification: Voice answers

**Feature Branch**: `016-voice-answers`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature 016-voice-answers (roadmap M5, first feature): STT interface
plus local sidecar (faster-whisper, reusing ~/git/speech-to-text), push-to-talk then review then
send, hands-free mode, delivery metrics (fillers, pace, length). Screens: `live-behavioral` notes
3-5, the Practice setup 'Answer by' choice, and the app-settings 'Speech to text' row with notes 2
and 5. A local sidecar run by the app as a managed child process, typed failures, restart, a
speech-to-text interface with a fake for tests; push-to-talk by button or Space, review (edit,
re-record, discard) then send; hands-free with silence detection and a cancellable auto-send
countdown; typing always available; delivery metrics per answer (fillers from a config list, pace,
length, long pauses) shown after each answer and in the session summary and saved in the session
file; raw audio kept only when a setting allows (default off), saved under the session folder for
017; audio never leaves the machine; Settings section with status, model, device, start at launch,
keep audio, restart, test microphone and setup instructions."

## Clarifications

### Session 2026-12-22

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`
(D-240 to D-244).

- Q: Where are each voice answer's delivery numbers saved in the session file? → A: In the front
  matter, as a `delivery` list with one entry per voice answer keyed by its answer number (the
  order of "You" messages in the transcript, from 1), plus the session's `answer_by` mode; the
  readable transcript body is unchanged, so older files read as before.
- Q: In what format is kept audio saved? → A: As the browser recorded it (WebM/Opus), unconverted,
  at `sessions/<id>/audio/answer-<n>.webm`; the delivery entry names the file.
- Q: How does hands-free decide the person has stopped talking? → A: In the browser, from the
  microphone's loudness: speech is heard when the level rises clearly above the background level
  measured in the first half second, and the turn ends after 3 s below it once speech was heard.
  No audio is streamed anywhere to decide this.
- Q: Which answer mode does Practice select by default? → A: Push to talk when speech to text is
  available (as the wireframe shows), else Typing; the choice is not remembered between sessions.
- Q: When the chosen model is not on the computer yet, does it download on its own at first use?
  → A: No. The status says "Model download needed (about N MB)" and Settings offers "Download
  model"; the live mic is unavailable until it is downloaded. The download is the only network use
  and is started only by the person.

## User Scenarios & Testing *(mandatory)*

The person already runs typed mock interviews (006) that are graded (007) and kept in history
(008). Real interviews are spoken, so answering out loud is the main practice. This feature lets
the person answer by voice, transcribed on their own computer, check the words before they are
sent, and see how they delivered the answer: filler words, pace, length and long pauses. Nothing
spoken ever leaves the computer; only the reviewed transcript goes to the interviewer, exactly as
a typed answer does today.

### User Story 1 - Answer a question out loud with push-to-talk (Priority: P1)

In a live interview the person holds the mic button (or the Space key), speaks the answer, lets
go, waits a moment while it is transcribed locally, reads the transcript, fixes a misheard word,
and sends it. The interviewer replies as it does to a typed answer.

**Why this priority**: This is the feature. Without it nothing else in M5 is usable.

**Independent Test**: Start a behavioral mock with "Answer by: Push to talk", hold the mic,
release, edit the transcript in the review panel and send it; the interviewer's next turn arrives
and the session file holds the edited text as the answer.

**Acceptance Scenarios**:

1. **Given** a live session waiting for an answer and speech to text available, **When** the
   person presses and holds the mic button, **Then** recording starts, the mic shows it is
   recording, and a timer and a level meter move.
2. **Given** recording, **When** the person releases the button, **Then** the state shows
   "Transcribing locally…" and then a review panel holds the transcript in an editable text box.
3. **Given** the review panel, **When** the person edits the text and presses "Send answer",
   **Then** the edited text is sent as the answer and the review panel closes.
4. **Given** the review panel, **When** the person presses "Re-record", **Then** the transcript is
   dropped and recording starts again; **When** they press "Discard", **Then** the transcript is
   dropped and the mic returns to idle.
5. **Given** focus is not in a text field, **When** the person holds the Space key, **Then**
   recording runs while the key is held and stops when it is released. A short tap of the mic
   button (or Space) starts recording and a second tap stops it, so a person who cannot hold a key
   can still record.
6. **Given** a live session, **When** speech to text is not available, **Then** the mic is
   disabled with the reason ("Speech to text isn't set up yet." and a link to Settings) and the
   typed answer box works as before.

---

### User Story 2 - See how I delivered each answer (Priority: P1)

After each spoken answer the person sees its delivery: how long it was (seconds and words), pace
(words per minute), the number of filler words, and long pauses. At the end the session shows the
totals, and the session file keeps the numbers so they can be compared later.

**Why this priority**: The wireframe's answer shape panel promises length and filler count, and
delivery is the main thing voice practice adds over typing.

**Independent Test**: Send a spoken answer whose transcript has known fillers and word timings;
the panel shows the expected counts and the session file's front matter holds the same numbers.

**Acceptance Scenarios**:

1. **Given** a voice answer was transcribed, **When** it is in review, **Then** the answer shape
   panel shows its length ("2:48 · 412 words"), pace ("147 words/min"), fillers ("3 fillers: um ×2,
   you know ×1") and long pauses ("1 long pause, longest 4.2 s").
2. **Given** the person edits the transcript before sending, **When** it is sent, **Then** the
   saved filler and word counts come from the sent text, while length, pace and pauses come from
   the recording.
3. **Given** a session with voice answers ends, **When** the person opens the session page or the
   feedback report, **Then** a "Delivery" summary shows the voice answers' totals (answers by
   voice, total speaking time, average pace, fillers per minute, long pauses).
4. **Given** a typed answer, **When** it is sent, **Then** it has no delivery numbers (only its
   word count, as today) and the summary counts only voice answers.

---

### User Story 3 - Set up and check speech to text in Settings (Priority: P1)

The person opens Settings and finds a "Speech to text" section that says whether local speech to
text is ready. If it is not installed it shows the exact command to run. The person picks a model
size and device, presses "Test microphone", speaks for a few seconds and sees the transcript and
how long it took.

**Why this priority**: Voice answers depend on the local program being installed and on a model
that fits the computer; the person needs one place to set it up and check it.

**Independent Test**: With the fake speech to text, Settings shows "Ready (test mode)"; changing
the model saves it; "Test microphone" records from the (fake) microphone and shows the fake
transcript and a duration.

**Acceptance Scenarios**:

1. **Given** the local program is not installed, **When** Settings opens, **Then** the section
   says "Not installed" with the setup command to copy, and voice answers are unavailable.
2. **Given** it is installed and not running, **When** Settings opens, **Then** it says "Stopped
   (starts when you first record)" or, when "Start at app launch" is on, the status of the running
   program.
3. **Given** the program is loading its model, **Then** the status says "Loading the <model>
   model…"; once loaded it says "Ready · <model> on <GPU|CPU>".
4. **Given** the person chooses another model or device, **Then** the choice is saved and the
   program restarts with it at its next use; "Restart" restarts it now.
5. **Given** a model not yet on the computer, **When** it is chosen, **Then** the status says
   "Model download needed (about N MB)" with a "Download model" button; pressing it downloads the
   model once and the status shows the download until the model is ready. Voice answers stay
   unavailable until then.
6. **Given** any failure (crashed, timed out, model download failed), **Then** the status shows a
   plain message and a Restart button; the app never uses another speech service instead.
7. The section states: "Speech to text runs on this computer. Audio never leaves it and is never
   sent to an AI provider."

---

### User Story 4 - Hands-free answering (Priority: P2)

The person chooses "Hands-free". When the interviewer finishes asking, recording starts on its
own; when the person stops talking for a few seconds the answer is transcribed and shown with a
countdown ("Sending in 5…") that they can cancel to edit or re-record; otherwise it is sent.

**Why this priority**: It makes practice feel like a conversation, but push-to-talk already covers
the core need.

**Independent Test**: With a fake microphone that plays speech and then silence, a hands-free turn
records, stops after the silence, shows the countdown and sends; a second run cancels the
countdown and the transcript stays in review.

**Acceptance Scenarios**:

1. **Given** Hands-free mode and the interviewer's turn has just finished, **Then** recording
   starts automatically and the state says "Listening… stops after 3 s of silence".
2. **Given** recording in hands-free, **When** the person has spoken and then stays silent for the
   silence limit, **Then** recording stops and is transcribed.
3. **Given** the transcript is ready, **Then** a countdown of 5 seconds runs with a "Cancel
   auto-send" button; at zero the answer is sent; Cancel stops the countdown and leaves the
   transcript in review with Send, Re-record and Discard.
4. **Given** hands-free, **When** the person has not spoken at all, **Then** silence alone never
   ends the turn and nothing empty is sent; they can still stop by pressing the mic.
5. **Given** the session is paused or the interviewer is replying, **Then** no recording starts.

---

### User Story 5 - Choose how to answer, and keep audio only if I want to (Priority: P2)

In Practice the person picks "Answer by: Typing, Push to talk or Hands-free". In the live screen
they can switch mode at any time, and typing always stays available. In Settings they can choose
to keep the audio of their answers (off by default); when on, each answer's audio is saved in the
session's folder for replay later.

**Why this priority**: The choice is needed to start in voice mode; keeping audio is a privacy
setting with a safe default.

**Independent Test**: Start with "Push to talk" and see the mic mode selected in the live screen;
switch to Typing and type an answer. Turn "Keep audio" on and send a voice answer: an audio file
appears in the session folder; with it off, no audio file is written.

**Acceptance Scenarios**:

1. **Given** speech to text is not available, **When** Practice opens, **Then** "Push to talk" and
   "Hands-free" are disabled with the reason and a link to Settings, and Typing is selected.
2. **Given** speech to text is available, **Then** Push to talk is selected by default; the
   choice is not remembered between sessions.
3. **Given** "Keep audio" is off (the default), **When** a voice answer is transcribed, **Then** no
   audio is written to disk anywhere, and any temporary copy is removed as soon as transcription
   ends.
4. **Given** "Keep audio" is on, **When** a voice answer is sent, **Then** its audio is saved in
   the session folder and the answer in the session file names that file.
5. **Given** a recording that is discarded or re-recorded, **Then** its audio is never saved.

---

### Edge Cases

- Microphone permission denied or no microphone: the mic shows "Microphone blocked. Allow it in
  the browser's site settings." and typing still works.
- Recording too short (under half a second) or a transcript with no words: "Nothing was heard. Try
  again." and the mic returns to idle; nothing is sent.
- Very long recording: recording stops by itself at 10 minutes and goes to transcription.
- The interviewer's reply starts or the session is paused/ended while recording: the recording is
  dropped (paused/ended) or kept to review (the reply cannot start while waiting for an answer).
- The local program crashes during transcription: the person sees "Speech to text stopped
  unexpectedly." with Try again (transcribe the same recording again after a restart) and
  Restart; the recording is kept in the page until sent, discarded or the page is left.
- Transcription takes longer than its limit: a timeout message with Try again.
- Two transcriptions at once (Settings test while a session records): they run one at a time.
- A model that does not fit on the GPU or a GPU library that is missing: the program falls back to
  the CPU and the status says "CPU"; this is the documented device choice "auto", not a different
  service.
- Device set to "GPU" and no GPU: a plain failure "No usable GPU. Choose Auto or CPU." — no
  silent switch.
- Hands-free with background noise that never falls silent: the person stops with the mic; the
  10-minute cap applies.
- A session file written before this feature (no delivery numbers) reads exactly as before.
- Editing the transcript to empty: Send is disabled.

## Requirements *(mandatory)*

### Functional Requirements

**Speech to text service**

- **FR-001**: All speech-to-text MUST go through one speech-to-text interface; feature code never
  names the concrete implementation. v1 has the local implementation and a fake used in tests and
  E2E, selected by an environment setting in the same way as the fake AI provider.
- **FR-002**: The local implementation MUST run a separate local program (the "sidecar") owned by
  the app server as a child process, reachable only on the loopback address, that transcribes
  audio into text, timed segments and, when available, word timings.
- **FR-003**: The sidecar MUST load its model lazily (at first transcription or when asked to warm
  up) and MUST report its state: starting, loading model, ready (model and device), failed.
- **FR-004**: The sidecar MUST try the GPU first and fall back to the CPU when device is "auto",
  including a GPU failure on first use; with device "cuda" it MUST fail plainly instead; with
  "cpu" it uses only the CPU.
- **FR-005**: The app MUST start the sidecar on first use, or at app start when "Start at app
  launch" is on, and MUST restart it on request and after a model or device change. Only one
  sidecar runs at a time and it stops when the app stops.
- **FR-005a**: A model that is not on the computer MUST NOT be downloaded automatically: the
  status says "Model download needed" with its approximate size, and only the person's "Download
  model" press starts the download.
- **FR-006**: Failures MUST be typed and shown with a plain message: not installed (the runner or
  the sidecar's dependencies are missing; the message includes the exact setup command), model
  download needed/failed, crashed, timeout, no usable GPU, bad audio. There MUST be no cloud
  speech service and no fallback to another speech service.
- **FR-007**: Transcription requests MUST be handled one at a time and have a time limit that
  scales with the audio length.
- **FR-008**: Audio MUST stay on the computer: it is sent only to the local sidecar on the loopback
  address and never to an AI provider or research agent.

**Live session**

- **FR-009**: The live screen MUST show a mic control with the states idle → recording (timer and
  level meter) → transcribing → review, as in wireframe note 3, and an answer mode switch (Typing,
  Push to talk, Hands-free) starting from the session's chosen mode.
- **FR-010**: The mic MUST be enabled only when speech to text is available and the session waits
  for an answer (not paused, not ended, interviewer not replying); otherwise it shows why.
- **FR-011**: Push-to-talk MUST work by holding the mic button or the Space key (when focus is not
  in a text field or another control that uses Space), and by tap-to-start/tap-to-stop on the
  button, Space or Enter, with labels that announce the state to screen readers.
- **FR-012**: After transcription the review panel MUST show the transcript in an editable text
  box with "Send answer", "Re-record" and "Discard"; Send uses the existing answer path, with the
  same length limit as typed answers.
- **FR-013**: Hands-free MUST start recording when the interviewer's turn ends, end it after 3
  seconds of silence once speech was heard (silence = the microphone level below a threshold set
  from the background level measured in the first half second, decided in the browser), and then
  run a 5-second auto-send countdown with Cancel; Cancel leaves the transcript in review.
- **FR-014**: Typing MUST remain available in every mode; typing into the answer box while a
  transcript is in review is allowed (the review text is the voice answer; the typed box is a
  separate answer).
- **FR-015**: Recordings MUST stop automatically at 10 minutes; recordings under 0.5 s or with no
  words MUST NOT be sent.

**Delivery metrics**

- **FR-016**: For each voice answer the app MUST compute, deterministically: duration in seconds,
  word count, pace in words per minute, filler count with a per-filler breakdown, and long pauses
  (gaps between words of at least 2 seconds: count and the longest).
- **FR-017**: Fillers MUST come from a plain configuration file listing single words and phrases
  (default: um, uh, er, ah, hmm, like, you know, I mean, sort of, kind of, basically, actually,
  literally); matching is whole-word and case-insensitive, and phrases count once.
- **FR-018**: Word and filler counts MUST be computed from the text that is sent; duration, pace
  and pauses from the recording's timings.
- **FR-019**: The metrics MUST be shown in the answer shape panel while the answer is in review
  and after it is sent, and the live screen MUST show running session totals for voice answers.
- **FR-020**: The metrics MUST be saved per voice answer in the session file's front matter as a
  `delivery` list keyed by answer number (the order of the person's messages, from 1), together
  with the session's answer mode; a file without them MUST read as before.
- **FR-021**: The session page and feedback report MUST show a small "Delivery" section with the
  session totals when the session has at least one voice answer.

**Privacy and settings**

- **FR-022**: A "Keep audio of my answers" setting MUST default to off. When off, no audio is
  written to disk by the app. When on, a sent answer's audio is saved as recorded (WebM) at
  `sessions/<id>/audio/answer-<n>.webm` and the answer's delivery entry names it.
- **FR-023**: Settings MUST have a "Speech to text" section with status, model (tiny, base, small,
  medium, large-v3), device (auto, GPU, CPU), start at app launch, keep audio, Restart, Test
  microphone (record up to 5 s, transcribe, show text and time) and the setup command when not
  installed, and MUST state that audio never leaves the computer.
- **FR-024**: The speech-to-text settings MUST be stored in a plain configuration file with
  documented defaults, overridable by a personal file, as the AI settings are.
- **FR-025**: Practice's "Answer by" MUST offer Typing, Push to talk and Hands-free; voice choices
  are disabled with the reason when speech to text is not available; the choice is kept in the
  session file.

**Testing**

- **FR-026**: No automated test MAY load a real model or use a real microphone; the sidecar has
  its own fast tests with the engine replaced, the app's tests use a fake sidecar process and the
  fake speech to text, and E2E uses the fake plus the browser's fake microphone, headless.
- **FR-027**: An opt-in live check MUST run the real sidecar on a short bundled recording,
  outside the full suite.

### Key Entities

- **Speech-to-text settings**: model, device, start at launch, keep audio.
- **Speech-to-text status**: state (not installed, stopped, starting, loading, downloading, ready,
  failed), model, device, message, setup command.
- **Transcript**: text, duration, segments (start, end, text), words (start, end, word).
- **Delivery metrics** (per voice answer): seconds, words, words per minute, fillers (total and per
  filler), long pauses (count, longest seconds), audio file (optional).
- **Delivery summary** (per session): voice answers, total seconds, average pace, fillers per
  minute, long pauses.
- **Answer mode**: typing, push-to-talk, hands-free.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person can record, review, edit and send a spoken answer with no more than three
  actions after speaking (release, edit, send).
- **SC-002**: With the model loaded, a 1-minute answer is transcribed in under 10 seconds on the
  developer machine's GPU (checked by the opt-in live check, not the suite).
- **SC-003**: Delivery numbers for the same transcript and timings are identical on every run.
- **SC-004**: With "Keep audio" off, no audio file exists anywhere in the library after a voice
  session.
- **SC-005**: Every failure of local speech to text shows a plain message and a next step (setup
  command, Restart or Try again); typing is never blocked by it.
- **SC-006**: The full test suite stays green, headless, with zero skipped tests and well under
  5 minutes, including the sidecar's own tests.

## Assumptions

- The browser captures the microphone; the sidecar receives whole recordings (not live
  streaming), matching the speech-to-text repo's record → transcribe pattern.
- The default model is "small" when a GPU is present and "base" on the CPU ("auto"); the person
  can choose any listed model.
- Models are downloaded once from the public model hub when the person presses "Download model",
  and cached on the computer; this download is the only network use, and it carries no audio.
- English is the transcription language in v1.
- Long-pause threshold 2 s, hands-free silence limit 3 s, auto-send countdown 5 s and recording
  cap 10 minutes are fixed in v1.
- Interviewer speech, voice choice and audio replay arrive in 017.
