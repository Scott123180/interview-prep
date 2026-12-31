# UI contract: Settings polish (025)

## AI, per job

- Columns when the box is ≥ 48rem: Job, Provider, Model, Effort, Status, Test. No horizontal
  scroll. Below 48rem each row is a block: job name, then labeled Provider, Model, Effort, Status
  and the test button. Table roles are explicit (`role="table"` etc.).
- Disabled provider option: "Gemini (agy)"; hint under the select: "Research runs on Claude only."
  or "Antigravity CLI not available."
- Explanation above the table: "Test model sends one short prompt to the job's provider and model at
  its effort and checks that a usable answer comes back. Each test uses a little of that CLI's plan."
- Row button: text "Test model", accessible name "Test model for <job>". Status while testing
  "Testing…", then "Passed: <provider> · <model> answered in N.N s" or "Failed: <reason>".
- "Test all models"; announcement "Tested N jobs: P passed, F failed."
- Restore defaults (see below) next to Test all models.

## Restore defaults (AI, Speech to text, Voices)

- Nothing differs: no button; hint "<Section> uses the defaults."
- Something differs: button "Restore defaults". Pressing it shows a group "Restore defaults?"
  listing "<label>: <current> → <default>" per change, with "Restore defaults" (primary) and
  "Cancel". Confirming announces "Defaults restored: <labels>." in the section status line.

## Speech to text

- Status line; when downloading: a progress bar named "Speech model download" (value = received MB,
  max = total MB) and "Downloading the <model> model… X of Y MB".
- No Restart when ready/stopped/starting/loading/downloading/download needed. Not installed: the
  command, Copy, and "Check again". Failed: "Restart speech to text" and the hint "Stops the local
  speech engine and starts it again. Use it if speech to text stopped answering."
- Test microphone with the hint "Records up to 5 seconds and turns it into text on this computer."
  Outcome: "Passed: heard “…” in N.N s" or "Failed: nothing was heard in N.N s. Check the microphone."

## Voices

- No "Voice to download" block.
- Interviewer voice / Coach voice selects: "Automatic (<voice>)", installed English voices, then
  offered not-installed voices "<Label> · download, about N MB". While a voice downloads, the waiting
  select shows it, a progress bar named "<Role> voice download" with "Downloading <Label>… X of Y
  MB" sits under it, and the other not-installed options are disabled.
- Picking a not-installed voice announces "Downloading <Label>… it becomes the <role> voice when it
  arrives."; when it arrives: "Saved: <role> voice <Label>."
- No Restart unless failed ("Restart voices" + hint) or not installed ("Check again").
- Voice tests keep "Test interviewer voice" / "Test coach voice"; hint "Plays a sample sentence in
  that voice at the chosen speed."; announcement "Playing a sample in <Label>."
