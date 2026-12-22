# UI (017)

## Practice › All options

Checkbox "Interviewer voice" with hint "The interviewer's questions are spoken aloud, made on this
computer." Checked by default when voices are available; when not: unchecked, disabled, hint
"<status message> Set up voices in Settings." (link `/settings#voices-title`).

## Live session — region "Interviewer voice"

- Checkbox "Speak the interviewer's turns" (from `setup.interviewerVoice`; disabled with the reason
  when voices are unavailable).
- Button "Replay" (the last interviewer turn; disabled while recording or with no turn) and
  "Stop speaking" while speaking.
- Toggle button "Hide interviewer text" / "Show interviewer text" (`aria-pressed`).
- Status (`role="status"`): "Speaking…", "Press Replay to hear the interviewer" (autoplay blocked),
  failures "Couldn't speak: <message>" with "Try again".
- Hidden text: interviewer messages show "Text hidden" (still labelled Interviewer).
- Voice answer panel: hands-free shows "The interviewer is speaking…" until playback ends.

## Coach

Each finished coach reply: button "Read aloud" (`aria-label` "Read this reply aloud"), "Stop
reading" while playing. Hidden when voices are unavailable.

## Feedback report

Card "Listen to feedback" (region): primary button "Listen to feedback" / "Stop", a `<progress>`
labelled "Spoken summary progress" (sentence n of N), details "Show what is read" with the
sentences. Disabled with the reason and a Settings link when voices are unavailable.
Per-question review: `AnswerAudio` beside each answer with a recording.

## AnswerAudio (session page, report review, attempts)

`<figure>` with caption "Your answer, recorded" (+ " · Q<n>" where helpful) and `<audio controls
preload="none">` (`aria-label` "Your recorded answer <n>"); on error: "This recording is no longer
in the session folder."

## Settings — "Voices" section (`h2#voices-title`)

- Status line; `not_installed`: command in `<code>` + Copy; Restart.
- "Download voice": select "Voice to download" (offered voices not installed, sizes) + button
  "Download voice (about N MB)"; while downloading "Downloading <voice>… 12 of 63 MB".
- Selects "Interviewer voice" and "Coach voice": "Automatic (<resolved>)" then installed voices;
  role problems shown under each.
- Range "Speech speed" 0.7-1.3 step 0.1 with the value shown ("1.0×").
- Buttons "Test interviewer voice", "Test coach voice".
- Statement: "Voices are made on this computer. The text spoken and the audio never leave it."
- Status region (`role="status"`), file line "Voice settings are stored in <file>; the defaults are
  in config/tts.yaml." and config warnings.

## Settings — "Privacy" section (`h2#privacy-title`)

- Checkbox "Keep the audio of my answers (for replay)".
- Line "Saved audio: N recordings in M sessions (X MB)" or "No saved audio."
- Button "Delete all saved audio" (disabled when none) → `window.confirm` "Delete all N saved
  recordings? This cannot be undone." → result in the status.
- List "Stays on this computer": your voice recordings and kept audio; speech to text; the
  interviewer and coach voices; your library files. "Goes to the AI provider": the text of your
  answers and transcripts, role, plan and context you include. Never audio.
- Speech to text section: the keep-audio checkbox is replaced by "Keeping audio is set in
  Privacy." (link `#privacy-title`).

## AI table

Row "Voices": "Local sidecar, Piper · see Voices below" with the voice status text.
