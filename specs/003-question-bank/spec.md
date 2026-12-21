# Feature Specification: Question bank

**Feature Branch**: `003-question-bank`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Feature 003-question-bank (roadmap M1). Question bank screen and
question detail screen (wireframe sections `question-bank` and `question`): categories and
subcategories, collections (hand-made, plus the smart 'Never practiced'), search, a list with a
breadcrumb, question detail, and add and edit question, which writes the file. Builds on the
002 content library (read-only listing, filters, search, collections, taxonomy with counts, scale,
load issues, merge by id, live reload). Writes always go to the user's library folder, never to
the built-in seed; editing a built-in question creates a library copy with the same id that
overrides it. Written files use the same Markdown + YAML front matter format 002 loads and
round-trip cleanly; they are validated with the shared schema before writing, with errors shown
inline. Practice, history, stories, import and AI generation are later features."

## Clarifications

### Session 2026-12-21

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: How should the wireframe's practice-related parts (Practice this question, Practice
  selected, the mastery bar, Last and Tries columns, attempts, matching stories) appear before
  practice and stories exist? → A: Detail shows "Practice this question" as an unavailable button
  marked "Coming in M2", and "Stories that fit" (M6) and "Your attempts" (M2) as small
  placeholder cards. The list omits the mastery bar, the Last and Tries columns and "Practice
  selected"; its checkboxes serve "Add to collection" for now.
- Q: Is Delete (shown on the wireframe detail, not in the roadmap row) part of this feature, and
  for which questions? → A: Yes, for questions whose file is in the library only. For a library
  copy of a built-in question it is labelled "Revert to built-in" and brings the built-in version
  back. Built-in questions offer no Delete.
- Q: Does search narrow the current category or collection, or cover all questions? → A: All
  questions, as the wireframe's "Search all questions" says. Searching replaces the current
  filter; choosing a chip or collection clears the search.
- Q: How does the app know a question was practiced, before M2 defines sessions? → A: A question
  is practiced when any `sessions/*/session.md` in the library lists its id in a `questions`
  front matter list. Other files and keys are ignored; a missing or empty `sessions/` folder
  means nothing is practiced. M2 must write that list or update this rule.
- Q: When a built-in question is edited, what source does the library copy record, and what
  happens to fields the form does not show? → A: The copy keeps the original's source
  (`built-in`) and every field the form does not edit (rubric, starter code, tests); the detail
  marks it "Your copy of a built-in question". New questions get `source: mine`.

## User Scenarios & Testing *(mandatory)*

The user is the person preparing for interviews. Their questions are plain files: the built-in
seed shipped with the app, plus their own library folder (set in Settings, default
`~/InterviewPrep`). This feature gives them a screen to browse, search, read, write and group
those questions.

### User Story 1 - Browse by category and subcategory, then open a question (Priority: P1)

The person opens the Question bank. The header shows how many questions there are. The
Categories tab shows one card per category in taxonomy order, each with its question count and
its subcategory chips. Clicking a chip lists that subcategory's questions. The list has a
breadcrumb ("People management › Performance") and a Clear action that returns to all
questions. Each row shows the question, its category › subcategory and its source. Clicking a
question opens its detail: title, question text, category, levels, tracks, difficulty, tags, the
file path, what interviewers look for (signals) and likely follow-ups.

**Why this priority**: browsing and reading questions is the core of the screen, and every later
feature (practice, import) leads here.

**Independent Test**: with only the built-in seed loaded, open the Question bank, click a
subcategory chip, check the breadcrumb and the rows, then open one question and check its
detail.

**Acceptance Scenarios**:

1. **Given** the built-in seed, **When** the person opens the Question bank, **Then** the header
   shows the total question count, the Categories tab is selected, and the five category cards
   appear in taxonomy order, each with its count and one chip per subcategory.
2. **Given** the Categories tab, **When** the person clicks the "Performance" chip of People
   management, **Then** the list shows only People management › Performance questions and the
   breadcrumb reads "People management › Performance".
3. **Given** a filtered list, **When** the person presses Clear, **Then** the list shows all
   questions and the breadcrumb reads "All questions".
4. **Given** a category card, **When** the person activates the category name, **Then** the list
   shows every question in that category and the breadcrumb shows the category name alone.
5. **Given** any list, **When** the person opens a question, **Then** its detail screen shows the
   title, the question text, category › subcategory, tracks, levels by name, difficulty, tags,
   source, the file path, the signals and the follow-ups.
6. **Given** a question with no signals or no follow-ups, **When** its detail opens, **Then**
   that section says there are none yet instead of showing an empty box.
7. **Given** a filtered list, **When** the person reloads the page or shares its address, **Then**
   the same filter, collection or search is shown (the view is part of the address).

---

### User Story 2 - Search all questions (Priority: P1)

The person types words into "Search all questions". The list shows every question, in any
category, whose title, text or tags contain all the words. The breadcrumb shows the search.

**Why this priority**: with dozens to thousands of questions, search is the fastest way in.

**Independent Test**: type a word that appears in one known seed question and check that the
list narrows to matching questions with a search breadcrumb.

**Acceptance Scenarios**:

1. **Given** the Question bank, **When** the person searches "underperforming", **Then** the list
   shows the questions containing that word in any category, and the breadcrumb reads
   `Search: "underperforming"`.
2. **Given** a search with no matches, **When** the list updates, **Then** it says no questions
   match and offers Clear.
3. **Given** a subcategory is selected, **When** the person searches, **Then** the search covers
   all questions (the subcategory filter is replaced by the search).
4. **Given** a search, **When** the person clicks a subcategory chip, **Then** the search box is
   emptied and the subcategory filter applies.

---

### User Story 3 - Add a question, saved as a file (Priority: P1)

The person chooses Add question and fills a form: title, question text, category, subcategory,
tracks, levels, difficulty, tags, signals and follow-ups. On Save the app writes a new Markdown
file with YAML front matter into their library folder under
`questions/<category>/<subcategory>/`, then shows the new question's detail with its file path.
Mistakes (no text, no category, no track) are shown next to their fields and nothing is written.

**Why this priority**: the roadmap's M1 outcome is "you can add and edit questions, and
everything is plain files".

**Independent Test**: add a question through the form, check that a file appears in the library
folder with the expected front matter and text, and that the question is listed.

**Acceptance Scenarios**:

1. **Given** the add form, **When** the person fills title, text, category, subcategory and one
   track and saves, **Then** a file `questions/<category>/<subcategory>/<id>.md` exists in the
   library folder, the id is made from the title, and the detail screen shows the new question.
2. **Given** a saved question file, **When** the app loads it again, **Then** every field shown
   in the form has the value that was saved (the file round-trips).
3. **Given** the form with an empty question text, **When** the person saves, **Then** the text
   field is marked invalid with a message next to it, focus moves to the first invalid field,
   and no file is written.
4. **Given** a title that would make an id already used by another question, **When** the person
   saves, **Then** the new question gets a different id (a numeric suffix) and no file is
   overwritten.
5. **Given** the library folder does not exist yet, **When** the person saves a question,
   **Then** the folder and its `questions/<category>/<subcategory>/` subfolders are created.
6. **Given** the form is open, **When** the person cancels, **Then** nothing is written and they
   return to where they came from.

---

### User Story 4 - Edit a question; built-in questions get a library copy (Priority: P1)

From a question's detail the person chooses Edit, changes fields and saves. A question already in
their library is rewritten in place. A built-in question is never changed: the app writes a copy
with the same id into the library, which overrides the built-in one from then on. The detail
screen says when a question is the person's own copy of a built-in question.

**Why this priority**: the seed questions are starting points; people adapt them to their own
style and level.

**Independent Test**: edit a built-in question, check that the repository's `content/` file is
unchanged, that a library file with the same id now exists, and that the detail shows the edit.

**Acceptance Scenarios**:

1. **Given** a built-in question, **When** the person edits its follow-ups and saves, **Then** a
   library file with the same id holds the change, the built-in file is unchanged, and the
   question bank shows the edited version once (not twice).
2. **Given** a library question, **When** the person edits it and saves, **Then** its file is
   rewritten and no second file is created.
3. **Given** a library question whose category is changed, **When** it is saved, **Then** the
   file moves to the new `questions/<category>/<subcategory>/` folder and the old file is gone.
4. **Given** a library question file with extra front matter keys the app does not know, **When**
   the person edits it in the app and saves, **Then** those keys are kept.
5. **Given** the edit form, **When** the person saves with an invalid value, **Then** the error
   is shown next to the field and the file on disk is unchanged.

---

### User Story 5 - Hand-made collections (Priority: P2)

On the Collections tab the person sees every collection as a card with its name, question count
and kind (hand-picked, imported, from the coach, smart). They create a new collection by name,
select questions in the list with checkboxes and add them to a collection, open a collection to
see its questions, remove selected questions from it, and rename it. Each hand-made collection
is a small YAML file in the library's `collections/` folder listing question ids.

**Why this priority**: collections are the second way in (wireframe note 1) and let the person
group questions for a target loop, but browsing and writing questions come first.

**Independent Test**: create a collection, add two questions to it from the list, open it,
remove one, rename it, and check the YAML file after each step.

**Acceptance Scenarios**:

1. **Given** the Collections tab, **When** the person creates a collection named "Northwind
   loop", **Then** `collections/northwind-loop.yaml` exists in the library with that name, kind
   hand and an empty question list, and its card shows 0 questions.
2. **Given** two selected questions in the list, **When** the person adds them to "Northwind
   loop", **Then** the collection file lists both ids and its card shows 2.
3. **Given** a hand-made collection is open, **When** the person selects a question and removes
   it, **Then** the file no longer lists it and the list updates.
4. **Given** a hand-made collection, **When** the person renames it, **Then** its file keeps its
   id and file name and only the name changes.
5. **Given** a question already in a collection, **When** it is added again, **Then** it is
   listed once.
6. **Given** an imported, coach-built or saved-filter collection, **When** it is open, **Then** its
   questions are listed but rename, add and remove are not offered.

---

### User Story 6 - The smart "Never practiced" collection (Priority: P2)

The Collections tab always shows a "Never practiced" card (smart). It lists every question the
person has not practiced yet, based on the sessions in their library. Until practice sessions
exist (M2), that is every question.

**Why this priority**: it is the one smart collection that can work before practice history
exists, and it shows the pattern the "Needs work" collection follows later.

**Independent Test**: with no sessions folder, open Never practiced and check that it lists
every question; add a session file naming one question and check that it drops out.

**Acceptance Scenarios**:

1. **Given** no `sessions/` folder in the library, **When** the person opens Never practiced,
   **Then** every question is listed and the card count equals the total.
2. **Given** a session in the library that names a question as practiced, **When** Never
   practiced is opened, **Then** that question is not listed.
3. **Given** Never practiced, **When** the person looks for rename or remove, **Then** neither is
   offered (it is computed, not a file).

---

### User Story 7 - Delete a question from the library (Priority: P3)

From the detail of a question that lives in the library, the person chooses Delete and confirms.
The file is removed. If the question was a copy of a built-in question, the built-in version
shows again. Built-in questions cannot be deleted.

**Why this priority**: the wireframe shows Delete on the detail screen; it is small but not part
of the roadmap row's core.

**Independent Test**: add a question, delete it, check the file is gone and the list no longer
shows it.

**Acceptance Scenarios**:

1. **Given** a library question, **When** the person deletes it and confirms, **Then** its file is
   removed and the Question bank opens without it.
2. **Given** a library copy of a built-in question, **When** the person deletes it, **Then** the
   built-in question shows again, unchanged. The action is labelled as reverting to the
   built-in version.
3. **Given** a built-in question with no library copy, **When** its detail opens, **Then** no
   Delete action is offered.
4. **Given** the confirmation, **When** the person cancels, **Then** nothing is removed.

---

### User Story 8 - Files with problems are visible (Priority: P3)

If any content file failed to load (a typo in hand-written front matter), the Question bank says
how many files have problems and lists each file with the field and the message, so a hand-edited
question never just disappears without explanation.

**Why this priority**: constitution IV requires errors that name the file and field; 002 reports
them through the server, and this screen is where the person will notice a missing question.

**Independent Test**: put a question file with an unknown category in the library and open the
Question bank.

**Acceptance Scenarios**:

1. **Given** a library question file with an unknown category, **When** the Question bank opens,
   **Then** a notice says one file has a problem and, when expanded, names the file, the field
   `category` and the message.
2. **Given** no load errors, **When** the Question bank opens, **Then** no notice is shown.

### Edge Cases

- **Library folder missing**: browsing shows the built-in seed only. The first write creates the
  folder and the subfolders it needs.
- **Library folder not writable**: saving reports a plain-language error naming the folder; the
  form keeps its values.
- **Question removed on disk while its detail is open**: the next load of the detail says the
  question no longer exists and links back to the Question bank.
- **Unknown question id in the address**: the detail says no question has that id.
- **File changed on disk by hand while the edit form is open**: saving writes the form's values
  (last write wins); the person sees the result on the detail screen.
- **Category with no subcategories, or a subcategory with no questions**: the chip still shows,
  with a count of 0, and the list says no questions match.
- **Very long titles**: the list wraps them; the layout works at 360 px with no horizontal
  scroll of the page (the table may scroll inside its own box).
- **A title with no letters or digits** (for example "???"): the id comes from the question text
  instead; if that has none either, the title field reports that it needs a letter or digit.
- **Collection name that makes an existing collection id**: the new collection gets a numeric
  suffix; no file is overwritten.
- **Adding to a collection a question that was since deleted**: the unknown id is skipped.
- **Built-in hand-made collections** (none ship today): editing one writes a library copy with
  the same id, as with questions.
- **Library and built-in copies with the same id after an edit**: the list and counts show the
  question once.

## Requirements *(mandatory)*

### Functional Requirements

**Browsing**

- **FR-001**: The Question bank MUST show the total number of questions and an Add question
  action, which is the screen's primary action. The wireframe's Import entry point is added by
  feature 004 together with the import screen (D-045).
- **FR-002**: The Question bank MUST offer two tabs, Categories and Collections, with
  Categories selected by default.
- **FR-003**: The Categories tab MUST show one card per taxonomy category in taxonomy order, with
  the category's question count and one chip per subcategory showing its count. Library
  extensions to the taxonomy MUST appear like built-in categories.
- **FR-004**: Activating a subcategory chip MUST list that subcategory's questions; activating a
  category name MUST list the whole category.
- **FR-005**: The question list MUST show a breadcrumb naming the current view ("All questions",
  a category, "Category › Subcategory", "Collections › <name>" or `Search: "<words>"`) and a
  Clear action that returns to all questions.
- **FR-006**: Each list row MUST show a checkbox for selection, the question title as a link to
  its detail, "Category › Subcategory" by name, and the source (built-in, mine, imported, AI),
  marking library copies of built-in questions.
- **FR-007**: Search MUST cover all questions (title, text and tags, every word must match,
  case-insensitive) regardless of the selected category or collection, and MUST update the list
  as the person types without a separate submit.
- **FR-008**: The current tab, filter, collection and search MUST be part of the screen's address
  so reload, back and forward keep the view.
- **FR-009**: An empty result MUST say that no questions match and offer Clear.

**Question detail**

- **FR-010**: The detail screen MUST show title, text, category › subcategory, tracks, levels (by
  their scale names), difficulty, tags, source, the file path relative to its root and whether it
  is built-in, the person's own, or their copy of a built-in question.
- **FR-011**: The detail screen MUST show the signals ("What interviewers look for") and
  follow-ups ("Likely follow-ups"), each with an empty state when there are none.
- **FR-012**: The detail screen MUST show "Stories that fit" and "Your attempts" as placeholders
  naming the milestone they arrive in (M6 and M2), and "Practice this question" as an
  unavailable action marked "Coming in M2".
- **FR-013**: The detail screen MUST offer Edit, and Delete only for questions whose file is in
  the library.

**Writing questions**

- **FR-014**: The add and edit form MUST offer: title (optional; defaults to the first line of
  the text), question text (required), category and subcategory (from the merged taxonomy;
  subcategory choices follow the category), tracks (EM, IC; at least one), levels (from the
  scale, grouped by track; none means any level), difficulty (none, easy, medium, hard), tags,
  signals and follow-ups (one per line for signals and follow-ups).
- **FR-015**: Saving MUST write only inside the configured library folder, never inside the
  built-in content folder.
- **FR-016**: A new question MUST get an id derived from its title (or its text if the title is
  empty), made unique against every loaded question and every existing file at the target path
  by a numeric suffix, and MUST be written to `questions/<category>/<subcategory>/<id>.md`, with
  `source: mine`.
- **FR-017**: Editing a library question MUST rewrite its file, moving it to
  `questions/<category>/<subcategory>/` when the category or subcategory changed, and MUST keep
  front matter keys the app does not know. The id never changes on edit.
- **FR-018**: Editing a built-in question MUST write a library file with the same id at
  `questions/<category>/<subcategory>/<id>.md` and leave the built-in file unchanged; the library
  copy then overrides the built-in question. The copy keeps the original's `source` (`built-in`).
- **FR-019**: The written file MUST be Markdown with a YAML front matter block in the 002 file
  format (snake_case keys), with the question text as the body, and MUST load back to the same
  values. Fields the form does not edit (rubric, source, starter code, tests) MUST be kept.
- **FR-020**: Before writing, the app MUST validate the question with the same rules used when
  files load (shape, taxonomy and scale references). Invalid input MUST NOT write anything and
  MUST be reported per field, next to the field, with focus moved to the first invalid field.
- **FR-021**: After a successful save the question bank's data MUST include the change before the
  detail screen is shown (no stale view, no need to reload).
- **FR-022**: Deleting MUST ask for confirmation, then remove the library file; for a library copy
  of a built-in question the built-in version shows again.
- **FR-023**: Write failures (folder not writable, disk errors) MUST be reported in plain
  language, keeping the form's values.

**Collections**

- **FR-024**: The Collections tab MUST show a card per collection (built-in and library files,
  plus smart collections) with its name, question count and kind, and a "New collection" card.
- **FR-025**: Opening a collection MUST list its questions with the breadcrumb
  "Collections › <name>".
- **FR-026**: Creating a hand-made collection MUST write `collections/<id>.yaml` in the library
  with the name, `kind: hand` and a question list; the id is derived from the name and made
  unique by a numeric suffix.
- **FR-027**: The person MUST be able to add selected questions from any list to a hand-made
  collection, remove selected questions while viewing a hand-made collection, and rename a
  hand-made collection (name only; id and file name stay). A question appears at most once.
- **FR-028**: Only hand-made collections with a question list are editable. Imported, coach-built,
  saved-filter and smart collections MUST be shown read-only.
- **FR-029**: Editing a built-in hand-made collection MUST write a library copy with the same id.
- **FR-030**: The app MUST provide a smart "Never practiced" collection listing every question
  that no practice session in the library names (a session names a question by listing its id
  in the `questions` front matter list of `sessions/*/session.md`). A missing or empty
  `sessions/` folder means no question has been practiced. Its id MUST NOT be able to clash with
  a file collection's id.
- **FR-031**: A hand-made library collection MAY be deleted after confirmation; deleting it
  removes only its file, never its questions.

**Problems and accessibility**

- **FR-032**: When content files failed to load, the Question bank MUST show how many files have
  errors and, on request, list each with its file, field and message.
- **FR-033**: Every action MUST be reachable by keyboard with visible focus; form fields MUST
  have labels; errors MUST be announced; the screens MUST work at 360 px width without the page
  scrolling sideways.
- **FR-034**: Each screen MUST give immediate feedback: a loading state while data loads, and a
  status message after saving, creating, renaming, adding, removing or deleting.

### Key Entities

- **Question**: as defined by 002 (id, title, text, category, subcategory, tracks, levels,
  difficulty, tags, signals, follow-ups, rubric, source, starter code, tests, origin, path). This
  feature adds the ability to write one.
- **Question draft**: the values the add/edit form sends: title, text, category, subcategory,
  tracks, levels, difficulty, tags, signals, follow-ups. Validated with the question file rules.
- **Collection**: as defined by 002 (id, name, description, kind, question ids or a saved filter,
  origin, path). This feature writes hand-made ones.
- **Collection summary**: what a collection card shows: id, name, kind, question count, whether it
  is editable, and whether it is smart.
- **Practice record (read only)**: the set of question ids named by sessions in the library's
  `sessions/` folder; empty until M2 writes sessions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From opening the Question bank, a person reaches the detail of any seed question in
  at most 3 actions (chip, then question; or search, then question).
- **SC-002**: A question added through the form appears as a readable Markdown file in the
  library and in the list within 2 seconds of pressing Save.
- **SC-003**: 100% of questions saved through the form load back with identical values (verified
  by automated round-trip tests over every built-in question).
- **SC-004**: No action in this feature changes a file under the built-in content folder
  (verified by tests that edit built-in questions).
- **SC-005**: Invalid input never writes a file, and each error names its field next to it.
- **SC-006**: Every screen in this feature has no serious or critical automated accessibility
  violations in light and dark themes, and works at 360 px.
- **SC-007**: The full test suite stays under 5 minutes, with this feature adding at most three
  end-to-end journeys.

## Assumptions

- Practice sessions (M2) are stored as `sessions/<folder>/session.md` with front matter; this
  feature reads only a `questions` list of ids from that front matter to decide what was
  practiced. M2 may refine the session format and must keep that list (or update this rule).
- Mastery bars, Last score and Tries columns, "Practice selected", matching stories and attempts
  need practice history or the story bank and are left out or shown as placeholders until then.
- Last write wins if a file is changed by hand while its edit form is open; the app has a single
  local user.
- Comments in a hand-edited front matter block are not preserved when the app rewrites that file;
  unknown keys are.
- Import (004) owns the import screen; this feature only links to it.
- The "Needs work" smart collection needs scores and arrives with M2 history.
