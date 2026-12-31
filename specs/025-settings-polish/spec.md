# Feature Specification: Settings polish

**Feature Branch**: `025-settings-polish`

**Created**: 2026-12-30

**Status**: Draft

**Input**: Roadmap feature 025 (M9 Polish): "Settings: the AI-per-job table fits without a horizontal scroll bar at normal widths; each Test button says what it tests and what passed; Restore defaults for the AI-per-job table (and other settings sections where it makes sense); explain or remove speech to text's Restart; download progress for the speech model; English-only voices (none from other languages in Settings, setup or downloads); picking a voice downloads it itself, with progress, instead of a separate download step." Screens: `app-settings` (Settings) and `setup` (Practice setup, only its voice messages).

## Source of the requirements

Your feedback after M8, logged in `docs/decisions.md` (source "M9 input"):

- **D-409**: "Only English interviewer and coach voices are needed; other-language voices go away."
- **D-410**: "Settings › AI per job shows a horizontal scroll bar although the screen has room; fix the layout."
- **D-411**: "The Settings Test button is ambiguous: it should say what it is testing."
- **D-412**: "Add a way to restore the default settings."
- **D-413**: "The Restart button in speech to text is unclear; explain it or remove it."
- **D-414**: "Show progress while the speech model downloads."
- **D-415**: "The voice selection is good, but having to download a voice before you can pick it is confusing; picking a voice should get it" ("why would I know to download before I select").

Wireframe `app-settings` notes that still hold: (1) model and effort per job behind the provider interface, defaults in `config/ai.yaml`; (2) what leaves the machine is stated, no silent fallback; (3) different Piper voices for interviewer and coach, and speed; (4) library folder; (5) privacy.

## Clarifications

### Session 2026-12-30

- Q: When a picked voice is not installed, is the role's setting saved at once or only after the download succeeds? → A: Only after the download succeeds; until then the old voice stays in effect and the list shows the pending choice with progress (FR-025).
- Q: How should Restore defaults guard against a mistaken press: an inline confirmation, a browser dialog, or an Undo afterwards? → A: An inline confirmation in the section that lists what will change, with Restore defaults and Cancel; no Undo log (FR-011).
- Q: Should Restart be removed, explained, or shown only when it helps? → A: Shown only when it helps: "Check again" when not installed, "Restart speech to text" / "Restart voices" with an explanation when failed; hidden otherwise (FR-017 to FR-019).
- Q: Below which width does the AI table switch from columns to stacked job blocks? → A: When the AI box is narrower than 48rem (768 px), measured on the box itself, so a 1024 px window also stacks rather than scrolls (FR-001, FR-002).
- Q: What should each AI row's test button say: "Test", "Test model", or "Send test prompt"? → A: "Test model" (accessible name "Test model for <job>"), "Test all models" for all, with the explanation of what a test sends shown once above the table (FR-005, FR-006).

## What is there today

Observed with the fake providers at 1280 and 1440 px: the AI table needs 930–964 px inside an 844 px card, because a provider list grows to the width of its longest (disabled) choice, such as "Gemini (agy): Claude only for research", and the table has a fixed minimum width. The Test column is cut off and Status wraps letter by letter. Each row's button says only "Test", and a pass reads "works · 1.2 s". Speech to text always shows Restart, and the model download shows no progress. Voices has a separate "Voice to download" step above the voice pickers, the pickers list every voice found in the voices folder in any language, and Restart is always shown.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The AI table fits the screen (Priority: P1)

You open Settings on a laptop (1280 or 1440 px wide). The AI-per-job table shows every column, including the test button and its result, without a sideways scroll bar. On a narrow window or a phone (down to 360 px), each job appears as its own block with labeled provider, model, effort, status and test, so nothing has to scroll sideways.

**Why this priority**: It is the first thing on the Settings screen and it looks broken today (D-410).

**Independent Test**: Load Settings at 1280, 1440 and 360 px and check that the AI box never scrolls sideways and that every control is visible and labeled.

**Acceptance Scenarios**:

1. **Given** a 1280 px or 1440 px window, **When** Settings opens, **Then** the AI box shows the Job, Provider, Model, Effort, Status and Test columns in full, with no horizontal scroll bar inside the box or on the page.
2. **Given** a 360 px window, **When** Settings opens, **Then** each job is a stacked block whose provider, model and effort are labeled, and neither the page nor the box scrolls sideways.
3. **Given** company research, which only runs on Claude, **When** its provider choices are shown, **Then** Gemini is listed with a short label and disabled, and the reason ("research runs on Claude only") is shown as a hint beside the control rather than inside the choice.

---

### User Story 2 - Tests say what they test and what passed (Priority: P1)

You press a test button and know what it checks. The AI row button says it tests that job's model. A short line explains that a test sends one short prompt to the chosen provider and model, at the chosen effort, and checks that a usable answer comes back, and that this uses a little of your CLI plan. The result names what passed: for example "Passed: Claude · Opus 5.5 answered in 1.2 s", or "Failed: …" with the reason. "Test all" names what it tested and how many passed. Test microphone and the voice tests say what they do and what happened.

**Why this priority**: D-411. An ambiguous test is worse than none.

**Independent Test**: Press each test with the fake providers and read the button names, the explanation and the result text.

**Acceptance Scenarios**:

1. **Given** the AI table, **When** you read a row, **Then** its button is named for what it tests ("Test model", with the job named for screen readers), and an explanation of what a test sends and costs is visible near the table.
2. **Given** a working fake provider, **When** you test the Grader row, **Then** its status reads "Passed: <provider> · <model> answered in N.N s".
3. **Given** a failing provider, **When** you test a row, **Then** its status reads "Failed: " followed by the plain reason.
4. **Given** "Test all models", **When** it finishes, **Then** the announcement says how many jobs were tested, how many passed and how many failed.
5. **Given** Speech to text, **When** you look at Test microphone, **Then** a line says it records up to 5 seconds and turns it into text on this computer; a pass reads "Passed: heard “…” in N.N s".
6. **Given** Voices, **When** you press a voice test, **Then** a line says it plays a sample sentence in that voice at the chosen speed, and the announcement names the voice that played.

---

### User Story 3 - Picking a voice gets it (Priority: P1)

You open the Interviewer voice list. It shows only English voices: the ones already on this computer and the ones that can be downloaded, which are marked with their size. You pick one that is not downloaded. It downloads at once, a progress bar under that list shows how much has arrived, and when it is done it becomes the interviewer's voice. There is no separate "Voice to download" step.

**Why this priority**: D-409 and D-415. The current two-step flow confuses, and other-language voices should not appear.

**Independent Test**: With the fake voices, pick a voice that is not installed, see the progress, then see it selected and saved.

**Acceptance Scenarios**:

1. **Given** the voices folder holds English and non-English voices, **When** you open either voice list, **Then** only English voices are listed, plus "Automatic".
2. **Given** an offered English voice that is not installed, **When** you look at the list, **Then** it is listed as "<Name> (US English) · download, about 63 MB".
3. **Given** you pick that voice, **When** the download runs, **Then** the list shows your choice, a progress bar and "Downloading <Name>… X of Y MB" appear under it, and other not-installed voices cannot be picked until it ends.
4. **Given** the download finishes, **When** the screen refreshes, **Then** the voice is installed, selected for that role and saved, and the announcement says so.
5. **Given** the download fails, **When** the screen refreshes, **Then** the role keeps its previous voice, and the reason is shown.
6. **Given** a non-English voice was set for a role by hand in the settings file, **When** Settings or a session uses that role, **Then** the voice is not used, and Settings says it is not an English voice and asks you to pick another.
7. **Given** no English voice is installed, **When** you open Settings or Practice, **Then** the message tells you to pick a voice in Settings › Voices to download it (no reference to a separate download step).

---

### User Story 4 - Restore defaults (Priority: P2)

After experimenting, you put a section back to its defaults with one button and a confirmation that says what will change. AI per job returns every job to the documented defaults. Speech to text returns its model, device and start-at-launch setting. Voices return to automatic voices, normal speed and start-at-launch off. Downloaded voices, the voices folder, the keep-audio choice and the library folder are left alone.

**Why this priority**: D-412. Useful, but not blocking.

**Independent Test**: Change settings in each section, press Restore defaults, confirm, and check the values and the personal settings files.

**Acceptance Scenarios**:

1. **Given** every AI job uses its default, **When** you look at the AI box, **Then** Restore defaults is not offered, and a hint says every job uses the defaults.
2. **Given** the Grader and the Interviewer were changed, **When** you press Restore defaults, **Then** a confirmation lists "Grader" and "Interviewer" with the defaults they will return to, offering "Restore defaults" and "Cancel".
3. **Given** you confirm, **When** the save completes, **Then** both rows show their defaults, your personal AI settings file no longer overrides any job, and the announcement says the defaults were restored.
4. **Given** you cancel, **When** the confirmation closes, **Then** nothing changes.
5. **Given** a changed speech model, **When** you restore Speech to text's defaults, **Then** model, device and start at launch return to their defaults and keep-audio is unchanged.
6. **Given** a picked interviewer voice and speed 1.2, **When** you restore Voices' defaults, **Then** both voices are Automatic, the speed is 1.0 and start at launch is off, and the downloaded voices stay installed.

---

### User Story 5 - Restart only when it helps; download progress for the speech model (Priority: P2)

Speech to text no longer shows an unexplained Restart. When it is not set up, the setup command is shown with a "Check again" button for after you run it. When it has failed, a "Restart speech to text" button appears with a line saying it stops the local speech engine and starts it again. Voices follow the same rule. When you download the speech model, a progress bar shows how many MB have arrived out of the total.

**Why this priority**: D-413 and D-414.

**Independent Test**: With the fake speech provider scripted as ready, failed, not installed and downloading, check which buttons show and that progress is visible.

**Acceptance Scenarios**:

1. **Given** speech to text is ready or stopped, **When** you look at the section, **Then** no Restart button is shown.
2. **Given** speech to text is not installed, **When** you look at the section, **Then** the command, a Copy button and "Check again" are shown, and the message says to press Check again after running the command.
3. **Given** speech to text failed, **When** you look at the section, **Then** "Restart speech to text" is shown with an explanation of what it does.
4. **Given** the model is downloading, **When** the section refreshes (about every second), **Then** a progress bar and "Downloading the <model> model… X of Y MB" are shown, and the progress grows as the files arrive.
5. **Given** voices are ready, **When** you look at Voices, **Then** no Restart is shown; when they failed, "Restart voices" is shown with its explanation.

### Edge Cases

- The model cache folder cannot be read during a speech model download: progress shows 0 MB of the total rather than failing.
- The downloaded size passes the listed size (the listed size is approximate): progress is capped at the total until the download ends.
- You pick a not-installed voice for the coach while the same voice is already downloading for the interviewer: both roles get it when it finishes.
- You pick a different not-installed voice while one is downloading: it is refused with "Another voice is downloading. Wait for it to finish." (the list prevents it in normal use).
- You change other voice settings during a download: they save at once; the downloaded voice is saved for its role(s) when it arrives.
- The personal settings file is not valid YAML: Restore defaults is refused with the same "Fix or delete <file> first" message as a save.
- A job's provider is changed by hand to a value the defaults do not use: Restore defaults lists it like any other changed job.
- The repo defaults file itself sets a non-built-in value: "default" means the value from the repo defaults file, as Settings already shows.

## Requirements *(mandatory)*

### Functional Requirements

**AI per job layout (D-410)**

- **FR-001**: The AI-per-job box MUST show all its columns without horizontal scrolling whenever the box is at least 48rem (768 px) wide (true at 1280 px and 1440 px windows).
- **FR-002**: Below that width (including 360 px) each job MUST show as a stacked block with visible labels for provider, model, effort, status and test, and with no sideways scrolling. It keeps the same accessible names, and screen readers still read it as a table of jobs.
- **FR-003**: Choices that cannot be picked (Gemini for research, Gemini when the Antigravity CLI is not available) MUST keep a short label, with the reason shown as a hint by the control.
- **FR-004**: The speech to text and voices rows of the table MUST follow the same layout rules.

**Tests that say what they test (D-411)**

- **FR-005**: Each AI row's test button MUST read "Test model", with an accessible name that includes the job ("Test model for Grader"). "Test all" MUST read "Test all models".
- **FR-006**: A visible explanation near the AI table MUST say that a test sends one short prompt to the job's provider and model at its effort, checks that a usable answer comes back, and uses a little of that CLI plan's usage.
- **FR-007**: A passed AI test MUST read "Passed: <provider> · <model> answered in N.N s". A failed one MUST read "Failed: <plain reason>". "Test all models" MUST announce "Tested N jobs: P passed, F failed."
- **FR-008**: Test microphone MUST be explained ("Records up to 5 seconds and turns it into text on this computer"), and its outcome MUST read "Passed: heard “…” in N.N s" or say what failed.
- **FR-009**: The voice tests MUST be explained ("Plays a sample sentence in that voice at the chosen speed"), and pressing one MUST announce which voice is playing.

**Restore defaults (D-412)**

- **FR-010**: AI per job, Speech to text and Voices MUST each offer "Restore defaults" only when at least one of their restorable settings differs from its default. Otherwise a hint says the section uses the defaults.
- **FR-011**: Restore defaults MUST first show a confirmation that lists each setting that will change and its default value, with Restore defaults and Cancel. Cancel changes nothing.
- **FR-012**: Confirming for AI per job MUST remove every job override from the personal AI settings file, keeping its other content. Each job then uses the repo defaults (`config/ai.yaml`).
- **FR-013**: Confirming for Speech to text MUST restore model, device and start at launch, and MUST NOT change keep-audio.
- **FR-014**: Confirming for Voices MUST restore interviewer voice, coach voice, speed and start at launch, and MUST NOT change the voices folder or delete downloaded voices.
- **FR-015**: Library and Privacy MUST NOT offer Restore defaults.
- **FR-016**: After a restore, the section MUST show the restored values and announce "Defaults restored." with what changed. A speech model or device change takes effect the way a normal save does.

**Restart only when it helps (D-413)**

- **FR-017**: Speech to text and Voices MUST NOT show Restart when ready, stopped, starting, loading, downloading or (for voices) when no voice is installed.
- **FR-018**: When not installed, each section MUST show "Check again" next to the setup command. The not-installed message MUST tell you to press Check again after running the command.
- **FR-019**: When failed, Speech to text MUST show "Restart speech to text" and Voices "Restart voices", each with a line explaining that it stops the local engine and starts it again.

**Speech model download progress (D-414)**

- **FR-020**: While the speech model downloads, the status MUST include the MB received and the total MB. Settings MUST show them as a progress bar with "Downloading the <model> model… X of Y MB", refreshed about every second.
- **FR-021**: Progress MUST be measured from the files arriving in the model's local cache. It never goes above the total, and an unreadable cache reads as 0.

**English-only voices and pick-to-download (D-409, D-415)**

- **FR-022**: The voice lists, the automatic choice and every voice used for speaking MUST consider only English voices. Non-English voices in the voices folder are never listed or used.
- **FR-023**: A role set by hand to an installed non-English voice MUST report "The <role> voice <id> isn't an English voice. Pick another in Settings › Voices." and not speak with it.
- **FR-024**: Each role list MUST show "Automatic (…)", the installed English voices, and the offered English voices not yet installed, labeled with "download, about N MB".
- **FR-025**: Picking a not-installed offered voice MUST start its download. The choice is saved for that role only after the download succeeds. On failure the previous choice stays, and the reason is shown.
- **FR-026**: During a voice download, the list for each waiting role MUST show the chosen voice, with a progress bar and "Downloading <Name>… X of Y MB" under it. Other not-installed voices are disabled until it ends. Only one voice downloads at a time. A request for a different voice while one runs is refused with a plain message.
- **FR-027**: The separate "Voice to download" control and the "Download voice" button MUST be removed.
- **FR-028**: The no-English-voice messages (Settings, Practice setup, live sessions, Listen to feedback) MUST say to pick a voice in Settings › Voices to download it.

**General**

- **FR-029**: Every new control MUST be keyboard operable, labeled, and announced through the section's status line (constitution VII). Each section keeps one obvious primary action.
- **FR-030**: Tests MUST use the fake AI, speech and voice providers. No test downloads a model or a voice or starts a CLI.

### Key Entities

- **Job setting default**: the provider, model and effort a job uses when your personal AI settings file does not override it (from `config/ai.yaml`).
- **Speech settings defaults / voice settings defaults**: the values from `config/stt.yaml` and `config/tts.yaml` (over the built-in defaults) that Restore defaults returns to.
- **Download progress**: for the speech model or a voice, the MB received and the total MB, plus (for a voice) the roles waiting for it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At 1280 px, 1440 px and 360 px, Settings has no horizontal scrolling in the AI box or on the page (0 px of overflow).
- **SC-002**: Every test button's visible name and its result say what was tested, and 100% of test results start with "Passed" or "Failed" (or name what was heard or played).
- **SC-003**: Getting a new voice takes one action (picking it) instead of two (download, then pick).
- **SC-004**: Each of the three sections can be returned to its defaults in two clicks (Restore defaults, then confirm).
- **SC-005**: During a speech model or voice download, the received MB shown increases at least every 2 seconds while bytes arrive.
- **SC-006**: 0 non-English voices appear in any voice list.

## Assumptions

- "Normal widths" means laptop windows of 1280 px and wider with the app's navigation shown. The settings content keeps its current maximum width.
- The offered voices remain the three US English Piper voices (Lessac, Ryan, Amy). No new voices are added.
- A voice counts as English when its language code starts with `en`, as 017 decided.
- Speech model progress compares the bytes in the model's cache folder with the model's listed approximate size. No change to the Python sidecar is needed.
- The voices folder setting has no control in Settings, so Restore defaults leaves it alone.
- Restore defaults is a confirmed, deliberate action on your own settings and needs no undo log (constitution VI covers AI inferences).
- Roadmap status is updated by the orchestrator, not by this feature.
