# Feature Specification: Context inbox

**Feature Branch**: `010-context-inbox`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Feature 010-context-inbox (roadmap M3): drop, paste and watch
folder; AI extraction into suggestions; apply or dismiss with a change log; new role from a job
description; questions extracted from pasted text (completes import). Screens: `context-inbox`
and `import`. Each inbox item is a library file (`inbox/<date>-<slug>.md`, front matter plus the
raw text). Extraction is one structured `extraction` job call per item, only when the person
asks, returning typed suggestions each with a quoted span of the text; quotes not found in the
text are dropped. Each suggestion is applied, edited then applied, or dismissed; applying writes
through the roles feature's role and timeline files, and every applied change is logged with an
Undo. Questions mentioned in an item, or pasted in Import's new paste box, go through the import
review step. No email or calendar integration, no link fetching."

## Clarifications

### Session 2026-12-21

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: Does extraction run automatically when an item arrives, or only when the person presses
  Extract? → A: Only when the person presses "Extract suggestions" on an item, for every source
  (paste, drop, watch folder). Adding is free and predictable; a watched folder can never spend
  usage on its own (no surprise spend).
- Q: Where is the change log of applied suggestions kept until the plan's "What changed" log
  exists (M4)? → A: One append-only library file, `inbox/changes.jsonl`: one line per applied
  change and one line per undo naming the change it reverts. Readable, rebuildable, and M4 can
  read it.
- Q: What does Undo do for a role created from the inbox: delete the folder or archive the role?
  → A: Archive it. The app never deletes roles (D-122); the person can delete the folder by hand.
- Q: Which file types does the inbox accept in this feature? → A: `.txt`, `.md`, `.eml` and
  `.pdf` (text layer only). `.docx` and fetching a job-posting link are deferred; the drop zone
  lists the accepted types.
- Q: Do items move to `inbox/done/` when processed, as the wireframe README layout says? → A: No.
  Items stay in `inbox/` with their status in front matter (ids and links never change); only the
  originals of files picked up from the watched folder move to `inbox/done/` once read into an
  item.

## User Scenarios & Testing *(mandatory)*

The user is the person preparing for interviews across several roles. Context about those roles
arrives as recruiter emails, job postings and their own interview notes. Today they must retype
every date, contact and stage change into the role by hand. This feature gives them one place to
drop or paste that context: the coach reads it and proposes changes, each shown with the words it
came from, and nothing changes until they say so. Every change can be undone.

### User Story 1 - Paste an email and apply what it says (Priority: P1)

The person opens Inbox, pastes a recruiter email into the box and presses Add. The email appears
under "Needs your OK" as a new item titled from its first line or subject. They press "Extract
suggestions". The screen has already told them the text goes to the configured AI provider and
model. A moment later the item lists what the coach found: which role it is about ("About
Larkspur Systems"), "Move to Screening", "Add contact: Dana Ruiz (Recruiter)", "Add round: Phone
screen on Jan 6", each with the exact words of the email that support it. They press Apply on
the stage change and on the contact. The role's board card moves to Screening, the contact is on
the role's Overview, and the role's Timeline shows both changes, marked as coming from the inbox.

**Why this priority**: This is the inbox's reason to exist: context in, role kept current, with
the person in control.

**Independent Test**: With one role in the library, paste an email, extract with a scripted AI
answer, apply a stage change and a contact, and check the role file, the timeline file and the
role page.

**Acceptance Scenarios**:

1. **Given** the Inbox screen, **When** the person pastes text and presses Add, **Then** a new
   item appears under "Needs your OK" with its title, its source ("Pasted") and its received date,
   and an item file is written in the library's `inbox/` folder holding the text.
2. **Given** a new item, **When** the person presses "Extract suggestions", **Then** one request
   goes to the extraction AI job, a progress message shows, and the item then lists its
   suggestions, each with its quote from the text.
3. **Given** extracted suggestions, **When** the person presses Apply on a stage change, **Then**
   the role's stage changes, the role's timeline records the move noting it came from the inbox,
   the suggestion shows "Applied" with an Undo button, and a status message confirms the change.
4. **Given** an applied contact suggestion, **When** the person opens the role, **Then** the
   contact is listed on the Overview and the Timeline shows "Contact added: …".
5. **Given** an item before extraction, **Then** no request has been sent to any AI provider.

---

### User Story 2 - Undo an applied change (Priority: P1)

The person applied a stage change by mistake. They press Undo next to it (or in the inbox's
change log). The role goes back to its previous stage, the timeline records the undo, and the
suggestion is back to waiting for a decision.

**Why this priority**: Constitution VI: an applied inference must be reversible.

**Independent Test**: Apply a stage change, undo it, and check that the role file has its
earlier stage, the timeline has an undo event, the change log marks the change undone and the
suggestion is pending again.

**Acceptance Scenarios**:

1. **Given** an applied stage change, **When** the person presses Undo, **Then** the role's stage
   is the one before the change, the timeline shows "Undid: …", the change log entry is marked
   undone, and the suggestion can be applied or dismissed again.
2. **Given** an applied change whose role field was changed again since (for example the stage was
   moved by hand), **When** the person presses Undo, **Then** nothing changes and a plain message
   says the role has changed since, naming what to do (edit the role by hand).
3. **Given** an applied note, **When** the person undoes it, **Then** the timeline keeps the note
   line (the timeline is append-only) and adds "Undid: note …".
4. **Given** a role created from the inbox, **When** the person undoes that change, **Then** the
   role is archived (never deleted) and the item's other applied changes for that role stay as
   they are.

---

### User Story 3 - Create a role from a job description (Priority: P1)

The person pastes a job posting and extracts it. The coach proposes "New role: Kestrel Health ·
Staff Software Engineer · their level L6 (IC)". They can press "Create role" directly, or "Edit"
to correct the company, title, track or level name first. The role is created in Researching
with the posting as its job description, and the item now says it is about the new role; the
item's other suggestions (a contact, a round) then apply to it.

**Why this priority**: The roles board starts with "Add a role from a job description" in the
wireframes; typing a role in by hand is the slow path.

**Independent Test**: Extract a job description with a scripted new-role answer, create the role
and check `role.yaml` (company, title, track, level name, job description equal to the item
text) and the role's `created` timeline event.

**Acceptance Scenarios**:

1. **Given** an item whose extraction proposes a new role, **When** the person presses "Create
   role", **Then** a role folder is created with that company, title, track, level name and the
   item's text as the job description, in stage Researching, and the change is logged.
2. **Given** the new-role proposal, **When** the person presses Edit, changes the title and
   presses "Create role", **Then** the role is created with the edited title.
3. **Given** an item with a new-role proposal not yet created, **Then** its role-dependent
   suggestions (stage, round, contact, level name, note) cannot be applied and say "Create the
   role or pick one first".
4. **Given** the role was created from the item, **Then** the item says it is about that role
   and its other suggestions can be applied to it.

---

### User Story 4 - Pull questions out of pasted text (Priority: P1)

On the Import screen the person pastes a list of questions, an article or interview notes into
the new "Or paste text" box and presses "Find questions". The AI pulls the questions out, and the
screen opens the same review step as a file import: each question with its guessed category
(editable), duplicates flagged, problems listed, then "Import N questions" writes them and
creates a collection for the batch. In the inbox, an item whose extraction found interview
questions offers "Review N questions", which opens that same review step for those questions.

**Why this priority**: It completes the import feature (the wireframe's paste box, deferred by
D-055) and keeps every question write behind the existing review.

**Independent Test**: Paste text in Import with a scripted extraction answer, reach the review
step with the questions listed, import them, and check the question files and collection.

**Acceptance Scenarios**:

1. **Given** the Import screen, **When** the person pastes text and presses "Find questions",
   **Then** the review step lists the questions found, each with its category and status, and the
   summary says "Found N questions in pasted text."
2. **Given** an extraction answer with a question whose quote is not in the text, **Then** that
   question is not listed and the review says how many were left out.
3. **Given** an inbox item with a questions suggestion, **When** the person presses "Review N
   questions", **Then** the Import screen opens at the review step with those questions, and after
   the import the inbox suggestion shows "Imported" with a link to the collection.
4. **Given** the paste box is empty, **Then** "Find questions" is disabled.
5. **Given** the AI fails, **Then** the step stays on "Choose source", a plain message names the
   failure and nothing is written.

---

### User Story 5 - Drop files and use the watched folder (Priority: P2)

The person drops a recruiter email saved as `.eml`, a `.txt` or `.md` file of notes, or a `.pdf`
job posting onto the Inbox's drop zone (or chooses files). Each becomes an item. They also save
files from their mail client into the library's `inbox/` folder; each new file there appears as
an item on the Inbox screen without them doing anything else, and the original file is moved into
`inbox/done/`. Nothing is extracted until they press Extract.

**Why this priority**: Files and the watch folder are the low-effort path for people who already
save emails, but pasting covers the same need.

**Independent Test**: Add a `.eml` file through the API and write a `.txt` into `inbox/`, then
list the inbox and check both items, their text, and that the original moved to `inbox/done/`.

**Acceptance Scenarios**:

1. **Given** a dropped `.eml` file, **Then** the item's title is the email's subject and its text
   starts with the From, To, Date and Subject lines followed by the plain-text body.
2. **Given** a dropped `.pdf` file with text, **Then** the item holds the PDF's text; a PDF with
   no text layer is refused with a plain message.
3. **Given** a dropped file of another type (for example `.docx`), **Then** it is refused with a
   message naming the supported types, and no item is made.
4. **Given** a file saved into the library's `inbox/` folder while the app runs, **When** the
   person looks at the Inbox (or it refreshes), **Then** the file shows as a new item with source
   "Watch folder", and the original is in `inbox/done/`.
5. **Given** a new item from the watch folder, **Then** no AI request has been made for it.

---

### User Story 6 - Edit, dismiss and finish items (Priority: P2)

The person edits a suggestion before applying it (for example the round date, the contact's
email, the stage), dismisses suggestions that are wrong, changes which role an item is about, or
dismisses a whole item (for example spam). Items with nothing left to decide move to "Done",
which lists them with what was applied.

**Why this priority**: Editing and dismissing make the suggestions trustworthy; "Done" keeps the
inbox short.

**Independent Test**: Edit a round suggestion's date and apply it; dismiss another suggestion;
check the item moves to Done when no suggestion is pending.

**Acceptance Scenarios**:

1. **Given** a suggestion, **When** the person presses Edit, changes a field and presses Apply,
   **Then** the applied change uses the edited value and the change log records it.
2. **Given** a suggestion, **When** the person presses Dismiss, **Then** it shows "Dismissed"
   and nothing in the role changes; a dismissed suggestion can be restored to pending.
3. **Given** an item about the wrong role, **When** the person picks another role in "About",
   **Then** its role-dependent suggestions apply to that role.
4. **Given** an item where every suggestion is applied or dismissed, **Then** it is listed under
   "Done" with its status "Processed".
5. **Given** any item, **When** the person presses "Dismiss item", **Then** it moves to "Done" as
   "Dismissed" and its pending suggestions are no longer offered; "Restore" brings it back.

---

### User Story 7 - Extraction fails or answers badly (Priority: P2)

The AI CLI is missing, signed out, times out, or answers something that does not fit the schema.
The item stays as it was, with a plain message naming the problem and a "Try again" button.
Suggestions whose quote is not in the text never show; the item says how many were left out.

**Why this priority**: Typed failures with no fallback are a project rule (constitution V).

**Independent Test**: Script a failure and a bad-quote answer in the fake provider and check the
item file is unchanged after the failure and that only suggestions with real quotes are stored.

**Acceptance Scenarios**:

1. **Given** a failing AI job, **When** the person presses Extract, **Then** the item file is
   unchanged, the screen shows the failure's plain message and "Try again".
2. **Given** an answer where 2 of 5 suggestions quote words not in the text, **Then** 3
   suggestions are stored and shown, and the item says "2 suggestions were left out because their
   quotes are not in the text".
3. **Given** an answer naming a role that is not in the library, **Then** the match is ignored and
   the item is about no role until the person picks one.
4. **Given** an item that was already extracted, **When** the person presses "Extract again",
   **Then** after a confirmation the pending suggestions are replaced and applied or dismissed ones
   are kept.

### Edge Cases

- No library folder is set: the Inbox says so and links to Settings; Add, drop and Extract are
  not offered.
- Pasted text that is empty or only whitespace: Add is disabled. Text over 200,000 characters (or
  a file over 1 MB) is refused with a plain message.
- An item file edited by hand with invalid front matter is listed under a problems notice naming
  the file and field, and is not overwritten or re-adopted.
- A file in `inbox/` that is hidden (starts with `.`), a folder, or of an unsupported type is left
  alone; an unsupported file is listed in the problems notice.
- Two files with the same name dropped the same day get different item ids.
- An applied change's role folder was deleted by hand: Undo says the role is gone and changes
  nothing.
- The role an item is about is archived: suggestions can still be applied (archived roles keep
  their files); the role is shown as archived.
- Applying a round that has the same name as an existing round updates that round's date instead
  of adding a second; applying a contact with the same name as an existing contact fills in its
  missing relation or email instead of adding a duplicate.
- The extraction answer has no suggestions: the item says "Nothing to suggest" and can be
  dismissed or moved to Done.
- A stage suggestion equal to the role's current stage is shown as "Already in <stage>" and
  cannot be applied.
- The `inbox/` folder does not exist: it is created when the first item is added.

## Requirements *(mandatory)*

### Functional Requirements

**Inbox items and sources**

- **FR-001**: The Inbox screen MUST replace the M3 placeholder at `/inbox` and offer a paste box
  with Add, a drop zone with a file chooser, and a line naming the library's watched folder.
- **FR-002**: Each item MUST be stored as one Markdown file in the library's `inbox/` folder,
  named `<YYYY-MM-DD>-<slug>.md` from the received day and its title, with YAML front matter
  (source, original file name when any, title, received time, status, the extraction result and
  each suggestion's state) and the item's text as the body.
- **FR-003**: Item sources MUST be: pasted text, a dropped or chosen file (`.txt`, `.md`, `.eml`,
  `.pdf`), and a file saved into the library's `inbox/` folder.
- **FR-004**: An `.eml` file MUST become readable text: From, To, Date and Subject lines, a blank
  line, then the plain-text body (decoded; an HTML-only body is converted to text). Its subject is
  the item title.
- **FR-005**: A `.pdf` file MUST become its text; a PDF with no text MUST be refused with a plain
  message. Other types (including `.docx`) MUST be refused naming the supported types.
- **FR-006**: The app MUST notice new files in the library's `inbox/` folder while it runs and
  when the Inbox is listed, turning each supported file that is not already an item into a new
  item (source "watch") and moving the original into `inbox/done/`.
- **FR-007**: Adding an item MUST NOT send anything to an AI provider.
- **FR-008**: Items MUST be listed newest first in two groups: "Needs your OK" (status new: not
  yet extracted, or with pending suggestions) and "Done" (processed or dismissed).
- **FR-009**: Item files that cannot be read MUST be reported with file and field, and never be
  overwritten or re-adopted by the app.

**Extraction**

- **FR-010**: "Extract suggestions" MUST make exactly one structured request through the
  `extraction` AI job with the item's text, its title and source, today's date, and the list of
  the library's roles (slug, company, title, stage, their level name). Prompts MUST be files in
  `prompts/extraction/`.
- **FR-011**: The answer MUST be validated against a schema. It holds a one-line summary, the
  matched role (one of the given slugs, with a quote) or none, and a list of suggestions of these
  kinds, each with a quote from the text: new role (company, title, track, their level name,
  whether the item is the job description), stage change (one of the six stages), round (name and
  optional date), contact (name, optional relation and email), level hint (their level name),
  questions (each question's text and quote), and note (text).
- **FR-012**: A suggestion whose quote does not occur in the item text (after the same
  normalization 007 uses: case, spacing, quote marks, dashes) MUST be dropped; a matched quote
  MUST be stored as the exact passage of the text. A question whose quote is not found MUST be
  dropped from its suggestion, and an empty questions suggestion dropped. A role match naming an
  unknown slug MUST be ignored. The number dropped MUST be stored and shown.
- **FR-013**: The Inbox MUST state, next to Add and Extract, that extraction sends the item's text
  to the provider and model configured for the extraction job, naming them.
- **FR-014**: AI failures MUST leave the item unchanged and show the failure's plain message with
  Try again; the app MUST NOT fall back to another provider or model.
- **FR-015**: Extracting an already extracted item MUST ask for confirmation, replace its pending
  suggestions and keep applied and dismissed ones.

**Suggestions, apply and the change log**

- **FR-016**: Each suggestion MUST show what it would change, its quote, and Apply, Edit and
  Dismiss; applied suggestions show "Applied" with Undo; dismissed ones show "Dismissed" with
  Restore.
- **FR-017**: Applying MUST write through the roles feature's write path, reading the role from
  disk, writing `role.yaml` atomically and appending timeline events marked as coming from the
  inbox item:
  - stage → the role's stage (no change when equal);
  - round → adds the round, or sets the date of the round with the same name;
  - contact → adds the contact, or fills the missing relation/email of the one with the same name;
  - level hint → the role's level name (the level calibration then shows its existing "made for
    another level name" mark);
  - note → a timeline note;
  - new role → creates a role (stage Researching) with the proposal's company, title, track and
    level name and, when the item is the job description, the item text as its job description;
    the item is then about that role.
- **FR-018**: Edit MUST let the person change the suggestion's fields (the same validation as the
  role form) before applying; the applied change uses the edited values.
- **FR-019**: Role-dependent suggestions MUST NOT apply while the item is about no role. The
  person MUST be able to choose the item's role from the library's roles.
- **FR-020**: Every applied change MUST be appended to the library change log
  (`inbox/changes.jsonl`) with its id, time, item, suggestion, role, a readable summary and the
  values before and after; the Inbox MUST show the recent changes with Undo.
- **FR-021**: Undo MUST revert the change when the role's field still holds the applied value
  (stage back; the added round or contact removed, or its previous value restored; the level name
  back), append an "undid" timeline event, mark the change undone in the change log, and set the
  suggestion back to pending. When the field has changed since, or the role is gone, Undo MUST
  change nothing and say why. Undoing a note appends "undid" only. Undoing a created role archives
  it.
- **FR-022**: Dismiss MUST change only the item file. "Dismiss item" sets the item's status to
  dismissed; "Restore" sets it back.
- **FR-023**: When no suggestion of an extracted item is pending, its status MUST become
  processed.

**Questions**

- **FR-024**: The Import screen MUST show the "Or paste text" box with "Find questions"; the
  text (up to 200,000 characters) MUST go through one `extraction` job request whose answer lists
  questions with quotes, category and subcategory guesses and tags, and the result MUST open 004's
  review step (same rows, statuses, category picker, duplicates, errors, import and collection).
  The collection's source label is "pasted text".
- **FR-025**: An inbox questions suggestion MUST offer "Review N questions", opening the Import
  review step with those questions (source label: the item's title); after the import, the
  suggestion MUST be marked imported with the collection's link. Questions are never written
  without the review step.
- **FR-026**: The Import paste box MUST state that the text goes to the configured extraction
  provider and model.

**Role timeline**

- **FR-027**: The role Timeline MUST show inbox-applied events with "from the inbox: <item
  title>" and undo events as "Undid: <summary>".

**General**

- **FR-028**: The Inbox screen MUST have one primary action per state (Add when nothing is
  waiting, else Extract or Apply on the first item), work by keyboard and screen reader, and work
  at 360 px width.
- **FR-029**: Without a library folder the Inbox MUST say so and link to Settings.

### Key Entities

- **Inbox item**: one file in `inbox/`; id (file name stem), title, source (paste, drop, watch),
  original file name, received time, status (new, processed, dismissed), the role it is about,
  the extraction (when, which AI, summary, dropped count) and its suggestions; body = the text.
- **Suggestion**: id, kind (new role, stage, round, contact, level hint, questions, note), quote,
  the kind's fields, state (pending, applied, dismissed, imported), the change id when applied.
- **Change**: one line in `inbox/changes.jsonl`: id, time, item, suggestion, role, kind, summary,
  before and after values; an undo is a later line naming the change it reverts.
- **Role and timeline** (feature 009): written only through the roles write path; timeline events
  gain an optional "from the inbox" label and a new "undid" event.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person can go from pasting a recruiter email to the role showing the new stage and
  contact in under one minute, with three presses after pasting (Add, Extract, Apply ×2 counted as
  one per change).
- **SC-002**: 100% of suggestions shown carry a quote that occurs in the item's text.
- **SC-003**: No AI request is ever made for an item the person has not asked to extract.
- **SC-004**: Every applied change can be undone from the Inbox, and after an undo the role file
  equals its state before the apply (for stage, round, contact and level name changes).
- **SC-005**: Creating a role from a pasted job description takes at most two presses after
  extraction (Create role, or Edit then Create role).
- **SC-006**: Questions pasted in Import reach the same review step as file imports; no question
  file is written without the person pressing Import.

## Assumptions

- Extraction uses the existing `extraction` job of the AI layer (default claude-opus-5-5, effort
  low); no new AI job is added.
- Link fetching, `.docx`, offer terms, story candidates from personal documents and email or
  calendar connectors are out of scope (later milestones or features).
- The plan's "What changed" log arrives in M4; until then the inbox keeps its own change log in
  the library, which M4 may merge or link.
- Items stay in `inbox/` with their status in front matter; only originals of watched files move
  to `inbox/done/`.
- Roles are archived, never deleted, by the app (D-122), so undoing a created role archives it.
- The person uses the app alone on their machine; there is no concurrent editing beyond hand
  edits of files.
