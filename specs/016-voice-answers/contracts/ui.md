# UI (016)

## Practice › All options — "Answer by"

Radios Typing, Push to talk, Hands-free. When `status.available` is false: Push to talk and
Hands-free disabled, hint "Voice answers need speech to text: <status message> Set it up in
Settings." (link "Settings" → `/settings#speech-title`), Typing checked. Otherwise Push to talk is
checked by default (D-243). The note under the form adds "Voice is transcribed on this computer;
only the text you send goes to the AI provider."

## Live session (`/live/:id`) — voice

- Answer mode switch (`role="radiogroup"`, label "Answer by"): Typing, Push to talk, Hands-free;
  starts from `setup.answerBy`; voice options disabled with the reason when unavailable.
- Voice panel (`region` "Voice answer", shown for the two voice modes, above the typed answer box):
  - Mic button: `aria-label` "Start answering" (idle), "Stop recording" (recording);
    `aria-pressed` true while recording; disabled with the reason ("The interviewer is replying…",
    "Paused", "Speech to text isn't available: … ").
  - State line (`role="status"`): idle "Hold the mic or Space to answer" (hands-free: "Listening
    starts when the interviewer finishes"), recording "Recording — release to stop" / "Recording —
    press again to stop" / hands-free "Listening… stops after 3 s of silence", "Transcribing
    locally…", review "Check your answer", errors (microphone blocked, nothing heard, STT failure
    with Try again).
  - Timer `m:ss` and a level meter (`role="meter"`, label "Microphone level") while recording.
- Review panel (`region` "Review before sending"): textarea "Transcript" (editable), primary
  "Send answer", "Re-record", "Discard". Hands-free countdown text "Sending in N…" and button
  "Cancel auto-send".
- Typed answer box unchanged (its disabled mic badge removed) and always visible below the voice
  panel (typing always available).
- Answer shape panel adds "Delivery" for the answer in review or the last voice answer:
  "Length 1:44 · 251 words", "Pace 145 words/min", "Fillers 3 (um ×2, you know ×1)", "Long pauses 1
  (longest 4.2 s)"; and "This session: N voice answers · 146 words/min · 1.2 fillers/min".

## Feedback report and session page

Card "Delivery" (only when `delivery` is non-empty): "Answered by voice: N of M answers",
"Speaking time 6:12", "Average pace 142 words/min", "Fillers 9 (1.5 per minute)", "Long pauses 3".

## Settings — "Speech to text" section (`h2#speech-title`)

- Status line with state text; `not_installed`: the command in `<code>` with a "Copy" button;
  `download_needed`: "Download model (about N MB)" button; failed: message.
- Select "Speech model" (tiny … large-v3, with sizes; hint "base is faster on computers without an
  NVIDIA GPU"), select "Device" (Automatic (GPU, else CPU), GPU (CUDA), CPU), checkboxes "Start
  speech to text when the app starts" and "Keep the audio of my answers (for replay)".
- Buttons "Restart" and "Test microphone" (records up to 5 s with a Stop button, then "Heard: …
  (1.3 s)").
- Statement: "Speech to text runs on this computer. Audio never leaves it and is never sent to an
  AI provider. Only the transcript you send goes to the interviewer."
- Status region (`role="status"`) for saves and errors; file line "Speech settings are stored in
  <file>; the defaults are in config/stt.yaml." and config warnings.
- The AI table's "Speech to text" row: "Local sidecar, faster-whisper · see Speech to text below"
  with the status text.
