# UI: system design round (020)

## /practice (006 setup, changed)

- "Interview type": System design is enabled (no "Coming in M7"). Choosing it sets Length to
  45 min when a question count was chosen.
- Question detail: Practice this question is a link for system design questions too.

## /live/:id for a system design session (wireframe `live-system-design`) — focus mode

- `h1` "System design · <Persona>"; header as 006 with the time left; the tag shows "Phase:
  <name>" instead of "Question N of M".
- Question card (`region` "Design question"): the question text.
- Three columns (stack at 360 px):
  1. **Phases** (`region` "Phases"): an ordered list of buttons, each named
     "<Phase>, <state>, <used> of <timebox>" (state: current, done, skipped, upcoming); the current
     one has `aria-current="step"` and shows "m:ss / m:ss", "over" when over time. Button "Next
     phase" (disabled in Wrap-up). Hint "Click a phase to make it current." Suggestion
     (`role="status"`): "The interviewer suggests moving to <phase>." + button "Move on".
  2. **Diagram** (`region` "Diagram"): the lazy canvas ("Loading the canvas…" while it loads), a save
     status ("Saved" / "Saving…" / error with `role="alert"`), and a disclosure "What the
     interviewer sees" showing the text form in a `<pre>`.
  3. **Notes** (`region` "Notes"): textarea "Notes", hint "Requirements, numbers and decisions. Sent
     to the interviewer and the grader.", "Saved" status.
- Interviewer pane (`region` "Interviewer"): "Interviewer said" + the last (or streaming) interviewer
  turn; button "Show transcript" / "Hide transcript" (`aria-expanded`) revealing 006's Conversation
  log; failure notice and Try again as 006.
- Answer area: 006/016's Answer by switch, voice panel and answer box. Sending waits for the board
  save to finish.
- Ended: 006's ending card ("See your feedback").

## /feedback/:id (007, changed)

- Card "Phase review" (`region`): a table Phase · Time · Comment; time "5:02 / 5:00"; "Not reached"
  for unvisited phases.
- Card "Diagram comments" (`region`): a list (hidden when empty).

## /history/:id (008, changed)

- For system design sessions, before the transcript: card "Diagram" (`region`) with the read-only
  canvas (or "The diagram cannot be shown: <issue>" / "Nothing was drawn."), a disclosure "Diagram
  as text", and card "Notes" (the notes or "No notes."). The scratchpad card is not shown.
