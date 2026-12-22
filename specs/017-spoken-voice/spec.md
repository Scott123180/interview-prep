# Feature Specification: Spoken voice

**Feature Branch**: `017-spoken-voice`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature 017-spoken-voice (roadmap M5, last feature before the gate):
TTS interface (Piper sidecar), interviewer and coach voices, spoken feedback, audio replay in
History, privacy settings. Screens: `live-behavioral` (note 2: interviewer turns spoken aloud with
local TTS and shown as text; replay and show/hide text), `feedback` (note 3: Listen to feedback;
note 4: audio replay if kept), `history` (note 3: audio replay if kept), `app-settings` (note 2:
what leaves the machine; note 3: different Piper voices for interviewer and coach, and speed;
note 5: privacy). A local text-to-speech sidecar run as a managed child process behind a
text-to-speech interface with a fake for tests; typed failures; no cloud speech and no silent
fallback; no automatic voice download (a Download voice button for a default English voice);
voice on/off in Practice setup and in the live screen; interviewer turns spoken sentence by
sentence as they stream; hands-free listening starts only after playback ends and the microphone
never records playback; Read aloud on coach replies; Listen to feedback reads a short summary
built from the report without a new AI call; replay of kept answer audio in History; a Privacy box
with keep audio, delete all saved audio, and what stays local versus what goes to the AI provider;
synthesized audio cached outside the library."

## Clarifications

### Session 2026-12-22

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`
(D-259 to D-263).

- Q: Is the voice engine a second sidecar program or an extra endpoint in the speech-to-text
  sidecar? → A: A second small sidecar (`sidecars/tts/`, its own uv project with piper-tts) started
  and managed by the same shared process-management code as speech to text; each can be installed,
  restarted and fail on its own.
- Q: How is the spoken feedback summary made? → A: Deterministically from the saved report (signal
  and level, summary, highest and lowest rubric dimensions, first next step); no AI call, so it is
  instant, free and identical every time.
- Q: When an answer has no saved recording, does History offer a synthesized "Listen" of the
  transcript? → A: No. Only real saved recordings get a player; a synthesized version of your own
  words could be mistaken for a replay.
- Q: Which voices can be downloaded, and how are roles assigned by default? → A: "Download voice"
  offers three English Piper voices (en_US-lessac-medium, the default, plus en_US-ryan-medium and
  en_US-amy-medium), one at a time, only on press. "Automatic" gives the interviewer the default
  voice if installed, else the first installed English voice, and gives the coach the first other
  installed English voice when there is one (so the two differ, as the wireframe shows), else the
  same voice. Any installed voice can be picked by hand.
- Q: How do the wireframe's two privacy checkboxes ("Delete recordings after transcription" and
  "Keep audio for replay") map to settings? → A: They are one setting: "Keep the audio of my
  answers (for replay)" (off = deleted after transcription), moved into Privacy; Speech to text
  links to it. "Delete all saved audio" removes the files and their references in the session
  files.

## User Scenarios & Testing *(mandatory)*

The person already answers mock interviews out loud (016), but the interviewer still only writes.
A real interview is a conversation you hear. This feature gives the interviewer and the coach a
voice made on the person's own computer, lets the person listen to a short spoken summary of a
report, and lets them hear their own kept answers again in History. A Privacy box says plainly
what stays on the computer (all audio, speech to text, voices) and what goes to the AI provider
(text only), and deletes saved audio on request.

### User Story 1 - Hear the interviewer ask the questions (Priority: P1)

With the voice on, each interviewer turn is spoken as it arrives, one sentence after another while
the reply is still streaming, and shown as text. The person can replay the last turn, hide the
interviewer's text to practice listening, and turn the voice off at any time. In hands-free mode
the microphone starts listening only after the interviewer has finished speaking, and pressing the
mic while the interviewer is speaking stops the voice first, so the recording never contains it.

**Why this priority**: it is the core of the feature and what the wireframe's live screen shows
first (note 2).

**Independent Test**: start a session with the voice on and a working voice; the first question is
spoken (a playback is observed); press Replay and it plays again; press Hide interviewer text and
the question's words are hidden while the conversation still shows that the interviewer spoke.

**Acceptance Scenarios**:

1. **Given** voices are available and Practice's "Interviewer voice" is on, **When** the interview
   starts, **Then** the first question is spoken, starting with its first complete sentence before
   the whole reply has arrived, and the text is shown as before.
2. **Given** a turn has been spoken, **When** the person presses "Replay", **Then** the last
   interviewer turn is spoken again from its start; pressing "Stop speaking" ends it at once.
3. **Given** the text is shown, **When** the person presses "Hide interviewer text", **Then** every
   interviewer message shows "Text hidden" instead of its words, the button reads "Show
   interviewer text", and the person's own messages stay visible; the choice lasts for the session
   on this page.
4. **Given** hands-free mode, **When** the interviewer's turn finishes streaming, **Then** listening
   starts only after its speech has finished playing (or was stopped).
5. **Given** push to talk and the interviewer is speaking, **When** the person presses the mic,
   **Then** the speech stops before the microphone opens.
6. **Given** the voice is on, **When** the person turns "Interviewer voice" off in the live screen,
   **Then** any speech stops and later turns are only shown as text; turning it on again speaks the
   next turn (and Replay works at any time voices are available).
7. **Given** speech fails mid-session (the voice engine stopped or the voice file is gone),
   **Then** the live screen shows the plain reason with "Try again", the text is shown again even
   if it was hidden, and the interview continues in text.

---

### User Story 2 - Choose and set up voices in Settings (Priority: P1)

Settings › Voices shows whether the voice engine is set up (with the exact setup command when it is
not), which voices are installed, a selector for the interviewer's voice and one for the coach's,
a speed slider, "Test voice" for each role, and "Download voice" when no English voice is
installed. Nothing is downloaded until the person presses Download.

**Why this priority**: without a voice nothing can be spoken; this machine has no English voice
yet, so the download path is the first thing the person meets.

**Independent Test**: with the fake engine and no voices, Settings says no English voice is
installed and offers Download voice; after choosing voices and speed the settings file holds them
and Test voice plays a short sentence.

**Acceptance Scenarios**:

1. **Given** the voice engine is not installed, **Then** Voices shows "not set up" with the exact
   setup command and a Copy button, and voice features elsewhere say why they are unavailable.
2. **Given** no English voice is installed, **Then** Voices says so and offers "Download voice"
   with a choice of the three offered English voices (default en_US-lessac-medium) and the
   approximate size; pressing it downloads the voice's two
   files into the voices folder, shows progress, and then lists the voice.
3. **Given** several voices are installed, **When** the person picks an interviewer voice, a coach
   voice and a speed, **Then** each change is saved at once to the personal voice settings file and
   confirmed.
4. **Given** a role's voice is "Automatic", **Then** the interviewer uses the default English
   voice if installed, otherwise the first installed English voice, and the coach uses the first
   other installed English voice (else the same one); a voice the person picked that is later
   removed is reported as missing, never silently replaced.
5. **When** the person presses "Test voice" for a role, **Then** a short sentence is spoken with
   that role's voice and speed, or the plain reason it cannot be is shown.

---

### User Story 3 - Listen to my feedback (Priority: P2)

On a finished report, "Listen to feedback" reads a short spoken summary in the coach's voice: the
hiring signal and level, the summary, the strongest and the weakest rubric areas and the first next
step. It is built from the report itself; no new AI call is made.

**Why this priority**: the wireframe's spoken feedback (note 3), deferred from 007 (D-099).

**Independent Test**: open a graded fixture report, press Listen to feedback; playback is observed,
the button becomes "Stop", and progress shows the part being read.

**Acceptance Scenarios**:

1. **Given** a ready report and voices available, **When** the person presses "Listen to
   feedback", **Then** the spoken summary plays sentence by sentence with a progress indicator, and
   the button reads "Stop" until it ends.
2. **Given** the same report, **Then** the spoken summary is the same text every time (no AI call),
   and the text being read can be shown on request.
3. **Given** voices are unavailable, **Then** the button is disabled and its reason links to
   Settings › Voices.

---

### User Story 4 - Replay my kept answers (Priority: P2)

When "Keep the audio of my answers" was on, each voice answer's recording is saved with the
session. The History session page, the feedback report's per-question review and the question's
"Your attempts" list show a player next to each answer that has audio. Answers without saved audio
show no player.

**Why this priority**: the wireframe's history and feedback replay (history note 3, feedback note
4), deferred by D-104.

**Independent Test**: a fixture session with a saved answer recording shows a player next to that
answer on the session page; playing it plays the recording.

**Acceptance Scenarios**:

1. **Given** a session whose answer 1 has saved audio, **When** the person opens its History page,
   **Then** answer 1 shows a labelled audio player ("Your answer, recorded") that plays that file,
   and other answers show none.
2. **Given** the same session, **Then** the report's per-question review and the question's
   attempts show the same player next to that answer.
3. **Given** the audio file was deleted by hand, **When** the person presses play, **Then** a plain
   message says the recording is no longer there.

---

### User Story 5 - Control what is kept and know what leaves (Priority: P2)

Settings › Privacy holds "Keep the audio of my answers (for replay)", shows how many recordings are
saved and their size, offers "Delete all saved audio" with a confirmation, and states what stays
on the computer (all audio, speech to text, voices) and what goes to the AI provider (the text of
answers, transcripts, role and plan data; never audio).

**Why this priority**: the wireframe's privacy box (note 5) and constitution V (state what leaves
the machine).

**Independent Test**: with saved fixture audio, Privacy shows the count; Delete all saved audio,
confirmed, removes the files and their references and the count reads none.

**Acceptance Scenarios**:

1. **Given** saved recordings, **Then** Privacy shows "N recordings in M sessions (size)".
2. **When** the person presses "Delete all saved audio" and confirms, **Then** every saved answer
   recording of every session that is not running is deleted, the sessions no longer list them,
   and the count reads "No saved audio"; cancelling deletes nothing.
3. **When** the person toggles keep audio here, **Then** the speech settings file changes and the
   Speech to text section no longer holds its own copy of the checkbox (it points to Privacy).
4. **Then** the box states, in plain words, what stays local and what goes to the AI provider.

---

### User Story 6 - Have the coach read a reply aloud (Priority: P3)

Each finished coach reply has a small "Read aloud" button that speaks it with the coach's voice;
pressing it again stops.

**Why this priority**: optional convenience named in the roadmap row (coach voice).

**Independent Test**: open a fixture coach conversation, press Read aloud on a reply; playback is
observed and the button reads "Stop reading".

**Acceptance Scenarios**:

1. **Given** voices are available, **Then** each finished coach reply shows "Read aloud"; a reply
   still streaming does not.
2. **When** the person presses Read aloud on another reply while one is playing, **Then** the first
   stops and the second plays.

---

### Edge Cases

- No voice engine, no English voice, the chosen voice missing, or the engine crashing: each is a
  typed failure with a plain message; nothing falls back to another engine or another voice.
- The voice download fails part way: partial files are removed, the reason is shown, and Download
  can be pressed again.
- The browser blocks playback until a user gesture: the live screen says "Press Replay to hear the
  interviewer" instead of failing silently.
- A very long turn or summary: it is spoken sentence by sentence; one sentence over the length
  limit is split at a comma or space.
- Text with markup characters (asterisks, square brackets, URLs) is spoken without them.
- The person leaves the page, pauses, or the interview ends while speaking: playback stops.
- Two places ask to speak at once (Replay while a turn is still being spoken, Read aloud on two
  replies): the newest request replaces the earlier one.
- A recording or a turn being played is cached; the same text, voice and speed is not made again
  while the cache holds it; the cache is outside the library and is limited in size.
- Delete all saved audio while an interview is running: that session's audio is kept and the
  confirmation says so.
- Old sessions without `interviewer_voice` read as before (voice off for replayed history; the
  live default only applies to new sessions).

## Requirements *(mandatory)*

### Functional Requirements

**Voice engine and interface**

- **FR-001**: All speech synthesis MUST go through one text-to-speech interface with a local
  implementation and a fake used by every test; feature code never names a concrete engine.
- **FR-002**: The local engine MUST be a program on this computer started by the app as a managed
  child process (started on first use, restarted on demand, stopped with the app), reachable only
  on the loopback address, using the same process management as speech to text.
- **FR-003**: The engine MUST list the installed voices (a voice is installed when its model file
  and its settings file are both in the voices folder) and synthesize text with a given voice and
  speed into playable audio.
- **FR-004**: Every failure MUST be typed with a plain message: not installed (with the setup
  command), no English voice, voice missing, downloading, download failed, crashed, timed out,
  text too long or empty. There is no cloud speech and no fallback to another engine or voice.
- **FR-005**: Voices MUST NOT be downloaded automatically. "Download voice" downloads one of the
  three offered English voices (default en_US-lessac-medium) — its two files — only when pressed, into the voices folder, writing partial files under
  a temporary name and removing them on failure.
- **FR-006**: Synthesized audio MUST be cached outside the library, keyed by text, voice and speed,
  within a size limit; nothing synthesized is written into the library.

**Settings**

- **FR-007**: Voice settings MUST be stored as YAML (repo defaults overridden by a personal file
  next to the other personal settings): interviewer voice, coach voice ("auto" or a voice id),
  speed (0.7 to 1.3 in steps of 0.1, default 1.0), voices folder, start at launch.
- **FR-008**: Settings › Voices MUST show the engine status (with the setup command and Copy when
  not installed), the installed voices in each role's selector (with "Automatic"), the speed
  slider, Test voice per role, Restart, and Download voice (with the offered voices not yet
  installed; shown prominently when no English voice is installed).
- **FR-009**: The AI table's "Voices" row MUST show "Local sidecar, Piper" with the voice status and
  point to the Voices section instead of "later".
- **FR-010**: Settings › Privacy MUST hold the keep-audio setting (moved from Speech to text, which
  links to it), the saved-audio count and size, "Delete all saved audio" with a confirmation, and a
  statement of what stays local (all audio, speech to text, voices) and what goes to the AI
  provider (text only).
- **FR-011**: Saving one speech setting MUST NOT overwrite another changed elsewhere (a save sends
  only the changed fields).

**Live session**

- **FR-012**: Practice setup MUST offer "Interviewer voice" (on by default when voices are
  available, else off and disabled with the reason and a Settings link); the choice is saved in the
  session file (`interviewer_voice`).
- **FR-013**: The live screen MUST have an "Interviewer voice" region with the on/off switch,
  "Replay" (the last interviewer turn), "Stop speaking" while speaking, "Hide/Show interviewer
  text", and a status line ("Speaking…", failures with Try again).
- **FR-014**: With the voice on, each interviewer turn streamed on this page MUST be spoken sentence
  by sentence: a sentence is requested as soon as it is complete in the stream, played in order,
  and the rest is spoken when the turn ends. Turns already in the transcript when the page opens
  are not spoken automatically.
- **FR-015**: Starting a recording (push to talk, re-record or hands-free) MUST stop playback
  before the microphone opens, and no playback may start while recording; hands-free listening
  MUST wait until the turn's speech has finished or was stopped.
- **FR-016**: Hiding interviewer text MUST replace the words of every interviewer message with
  "Text hidden" while keeping who spoke; a speech failure shows the text again.
- **FR-017**: Pausing, ending, leaving the page or turning the voice off MUST stop playback.

**Coach and feedback**

- **FR-018**: Each finished coach reply MUST offer "Read aloud" (coach voice) when voices are
  available; only one reply plays at a time.
- **FR-019**: A ready report MUST offer "Listen to feedback", which speaks a summary built
  deterministically from the report: signal and level, the summary text, the highest and lowest
  scored rubric dimensions with their scores, and the first next step; no AI call. Progress and
  Stop are shown; the summary text can be shown.

**Replay and saved audio**

- **FR-020**: The History session page, the report's per-question review and the question's
  attempts MUST show a labelled audio player next to each answer whose recording is saved;
  answers without saved audio show none (no synthesized stand-in).
- **FR-021**: Saved recordings MUST be served only from the session's own `audio/` folder by file
  names of the saved form; anything else is refused.
- **FR-022**: "Delete all saved audio" MUST delete every session's `audio/` folder and remove the
  `audio` references from the session files, except for running sessions (reported), and report
  what it deleted.

**Accessibility and layout**

- **FR-023**: Every new control MUST be keyboard operable with visible labels; speaking state is
  announced politely; all new UI works at 360 px.

### Key Entities

- **Voice settings**: interviewer voice, coach voice, speed, voices folder, start at launch.
- **Installed voice**: id (file name without extension), language, display name, quality, speaker
  name, files present.
- **Voice status**: engine state (not installed, no voice, stopped, starting, ready, downloading,
  failed), message, setup command, download offer (voice id and size), the resolved voice per role.
- **Speech request**: text (one sentence or a short passage), role (interviewer or coach), or an
  explicit voice and speed for tests.
- **Spoken summary**: the ordered sentences read for a report.
- **Saved audio summary**: number of recordings, sessions holding them, total bytes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With a warm voice, the first sentence of an interviewer turn starts playing before the
  whole turn has finished arriving (it is requested as soon as it is complete).
- **SC-002**: No recording made in a test with speech playing contains the speech: in every test
  the microphone opens only after playback has stopped.
- **SC-003**: The same report always produces the same spoken summary text, and listening to it
  makes no AI call.
- **SC-004**: With no voices on the computer, nothing is downloaded until the person presses
  Download voice; the app remains fully usable in text.
- **SC-005**: After "Delete all saved audio", no audio file remains in any non-running session
  folder and no session file references one.
- **SC-006**: The full test suite stays under 300 s and never loads a real voice model.

## Assumptions

- Piper (`piper-tts`) is the engine, in a uv-managed Python sidecar like 016's; voices are the
  `<id>.onnx` + `<id>.onnx.json` files in `~/.local/share/piper-voices/` by default.
- The default English voice is `en_US-lessac-medium` (about 63 MB) from the public Piper voices
  repository; that download is the feature's only network use and only on press.
- Speech is local only and English by default; the interviewer and coach prompts are English.
- Audio replay plays what 016 saved (`sessions/<id>/audio/answer-<n>.<ext>`); no transcoding.
- The opt-in `npm run smoke:tts` checks a real installed voice outside the test suite.
- Personas' own voices (wireframe library layout) are out of scope; voices are per role.
