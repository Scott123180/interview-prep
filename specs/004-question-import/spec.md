# Feature Specification: Question import

**Feature Branch**: `004-question-import`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Feature 004-question-import (roadmap M1). Import questions from
.md, .yaml, .json and .csv files or a folder (wireframe `import`: choose source → review →
done). Review step with an editable category per row, normalized-text duplicate detection
against existing questions and within the batch, and errors listed by file and row. On confirm,
write one Markdown question file per selected question into the library and create a hand-made
collection for the batch named after the source with the date. Inputs are untrusted: no code
evaluation, capped sizes, no path traversal. No AI: pasting text for AI extraction arrives with
feature 010. The Question bank gets its Import button back (D-045)."

## Clarifications

### Session 2026-12-21

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: Should duplicate detection be exact text only in v1, or use embeddings for near matches
  (wireframe open question 5)? → A: Exact match after normalizing case, whitespace and
  punctuation, against existing questions (text and title) and earlier rows of the batch. No
  embeddings or AI in v1.
- Q: Where are imported question files written: the 002/003 category folders, or a dated
  `questions/imported/<date>/` folder as the wireframe's done step shows? → A: The category
  folders, `questions/<category>/<subcategory>/<id>.md`, so imported questions look and behave
  exactly like hand-added ones; the batch is grouped by its collection instead.
- Q: What kind of collection does an import create: `import` (read-only, kept by the app) or a
  hand-made one? → A: A hand-made collection (`kind: hand`) named "Imported: <source>
  (<YYYY-MM-DD>)", so the person can rename it or remove questions like any collection they made.
- Q: What happens to a question whose category cannot be guessed, since every question file
  needs a taxonomy category and subcategory? → A: It shows "Needs a category", starts unchecked,
  and its checkbox is disabled until the person picks a category, which checks it. No
  "Uncategorized" category is added to the taxonomy.
- Q: How does the wireframe's "Or paste text" box (AI extraction) appear before AI exists? → A:
  It is not shown as a text box; a one-line note says pasting text for the AI to pull questions
  out arrives with the AI features in M3 (feature 010).

## User Scenarios & Testing *(mandatory)*

The user is the person preparing for interviews. They already have questions somewhere else: a
spreadsheet, a YAML or JSON list, or Markdown notes written in the app's own question format.
This feature brings those questions into their library folder as ordinary question files, after
a review step where nothing has been written yet.

### User Story 1 - Import a file and review what was found (Priority: P1)

From the Question bank the person presses Import. The Import screen shows three steps: Choose
source, Review, Done. On Choose source they pick one or more files (or drop them on the drop
zone) and press Read files. The Review step lists one row per question found: a checkbox
(checked means "import this"), the question, a category › subcategory picker with the app's best
guess preselected, and a status ("New", "Duplicate of …", "Needs a category", or an error). A
summary line says how many questions were found in how many files.

**Why this priority**: reading files and showing what would be imported is the heart of the
feature; nothing else works without it.

**Independent Test**: open the Import screen, choose a CSV file with three questions, press Read
files, and check that three rows appear with categories guessed and nothing written to the
library.

**Acceptance Scenarios**:

1. **Given** the Question bank, **When** the person presses Import, **Then** the Import screen
   opens on step 1 "Choose source", with a file picker, a folder picker, a drop zone and the
   file format shown inline.
2. **Given** a chosen CSV file with a header row and three question rows, **When** the person
   presses Read files, **Then** step 2 "Review" lists three rows, each checked, each with its
   question text and a preselected category › subcategory, and the summary reads "Found 3
   questions in 1 file."
3. **Given** a YAML file whose items carry `category` and `subcategory`, **When** it is read,
   **Then** those rows preselect that category › subcategory and say the category came from the
   file.
4. **Given** a row without a category whose text mentions "rate limiter", **When** it is read,
   **Then** the row preselects System design › APIs & rate limits, marked as a guess.
5. **Given** the Review step, **When** the person has not pressed the import button, **Then**
   the library folder is unchanged.

---

### User Story 2 - Confirm the import: files and a collection (Priority: P1)

On the Review step the person adjusts categories, unchecks anything they don't want, and presses
"Import N questions". The app writes one question file per checked row into their library, in
the same format as questions they add by hand, marked as imported. It creates a hand-made
collection holding exactly the imported questions, named after the source and the date. The
Done step says how many were imported and how many were skipped (duplicates, rows with errors,
rows left unchecked), where the files went, and offers "View in question bank" (which opens
the new collection) and "Import more".

**Why this priority**: writing the files is the outcome the person wants.

**Independent Test**: read a file with three questions, change one row's category, press Import
3 questions, and check three new question files in the library (one in the changed folder) and a
collection file listing their ids.

**Acceptance Scenarios**:

1. **Given** three checked rows, **When** the person presses "Import 3 questions", **Then**
   three question files appear in the library under `questions/<category>/<subcategory>/`, each
   marked `source: imported`, and each loads in the Question bank.
2. **Given** a row whose category the person changed to Behavioral › Failure, **When** the
   import runs, **Then** that question's file is in `questions/behavioral/failure/` and its
   category is Behavioral › Failure.
3. **Given** the import of `em-questions.csv` on 2026-12-21, **When** it completes, **Then** a
   hand-made collection named "Imported: em-questions.csv (2026-12-21)" lists exactly the
   imported questions, in the order they were listed.
4. **Given** the Done step, **When** the person presses "View in question bank", **Then** the
   Question bank opens on the Collections tab with the new collection's questions listed.
5. **Given** the Done step, **When** the person presses "Import more", **Then** step 1 opens
   again, empty.
6. **Given** an imported question whose title or id matches an existing question, **When** it is
   written, **Then** it gets its own new id (with a numeric suffix) and never replaces the
   existing question.

---

### User Story 3 - Duplicates are flagged, not imported by default (Priority: P1)

Questions that the person already has, or that appear twice in what they chose, are flagged.
Matching ignores letter case, spacing and punctuation. A duplicate row starts unchecked and says
what it matches: an existing question's title, or the earlier row of the batch. Checking it
imports it anyway ("keep both").

**Why this priority**: importing the same list twice, or a list overlapping the built-in
questions, must not fill the bank with copies.

**Independent Test**: read a file containing the text of a built-in question with different
case and punctuation, plus the same new question twice; check that both duplicates start
unchecked and name what they match.

**Acceptance Scenarios**:

1. **Given** a row "tell me about managing an  underperformer!!" and an existing question whose
   text is "Tell me about managing an underperformer.", **When** the file is read, **Then** the
   row is unchecked and its status reads "Duplicate of “<existing title>”".
2. **Given** the same question text in row 2 and row 5 of a file, **When** it is read, **Then**
   row 2 is new and row 5 is unchecked with a status naming row 2 of that file.
3. **Given** a duplicate row, **When** the person checks it and imports, **Then** it is written
   as a new question with its own id.

---

### User Story 4 - Rows with errors are listed, not silently dropped (Priority: P1)

Anything the app cannot import is listed on the Review step: a file that is not valid YAML or
JSON, a CSV row without question text, a value the app does not accept (an unknown level, a
difficulty other than easy/medium/hard), a file that is too large, or a file of another type.
Each error names the source file, the row or item, and the field when there is one. Error rows
have no checkbox and are not imported. Rows without any category guess are marked "Needs a
category" and stay unchecked until the person picks one.

**Why this priority**: the person must be able to trust that nothing vanished.

**Independent Test**: read a CSV where one row has no question text and one has an unknown
level, plus a `.txt` file; check that each problem is listed with its file and row, and that
the valid rows can still be imported.

**Acceptance Scenarios**:

1. **Given** row 4 of `bad.csv` has an empty question cell, **When** it is read, **Then** an
   error row reads "bad.csv, row 4: text — Missing question text." and is not importable.
2. **Given** a `.yaml` file that is not valid YAML, **When** it is read, **Then** one error row
   names the file and says it is not valid YAML; other files are still read.
3. **Given** a chosen `notes.txt`, **When** files are read, **Then** it is listed as skipped:
   not a .md, .yaml, .yml, .json or .csv file.
4. **Given** a row whose category cannot be guessed, **When** it is read, **Then** it shows
   "Needs a category", is unchecked, and cannot be checked until a category is picked; picking
   one checks it.
5. **Given** a Markdown file whose front matter starts with `---js`, **When** it is read,
   **Then** it is an error row ("Front matter must be YAML") and no code runs.

---

### User Story 5 - Import a whole folder (Priority: P2)

The person picks a folder instead of files. Every supported file inside it, at any depth, is
read; hidden files and folders are ignored; other files are listed as skipped. The collection is
named after the folder.

**Why this priority**: a folder of Markdown notes is a common source, but single files cover the
main path.

**Independent Test**: pick a folder holding one `.md`, one `.yaml` and one `.png`; check that
the two supported files are read, the image is listed as skipped, and the collection is named
after the folder.

**Acceptance Scenarios**:

1. **Given** a folder `interview-notes` with `a.md`, `sub/b.yaml` and `.hidden.md`, **When** it
   is read, **Then** questions from `a.md` and `sub/b.yaml` are listed with those relative paths
   as their source and `.hidden.md` is not mentioned.
2. **Given** that folder is imported on 2026-12-21, **Then** the collection is named
   "Imported: interview-notes (2026-12-21)".

---

### Edge Cases

- **Nothing importable**: if no row is checked, the import button is disabled and says "Import 0
  questions"; Back returns to step 1 with the same files chosen.
- **No files chosen**: Read files is disabled until at least one file is chosen.
- **Too much at once**: a file over 1 MB is listed as an error without being read; more than
  200 files, more than 5 MB in all, or more than 1,000 questions in one batch is refused with a
  message saying the limit, and nothing is listed.
- **No library folder**, or the library folder is the built-in content folder: confirming fails
  with the same message adding a question gives (choose a library folder in Settings); nothing is
  written.
- **A problem appears at confirm time** (the taxonomy changed meanwhile, the folder cannot be
  written): nothing from this batch is left behind; the Review step stays open with the message.
- **Same file name in two subfolders**: rows name their path relative to the chosen folder, so
  they stay distinguishable.
- **Explicit `id` in a file**: used as the preferred id when it is free and well formed;
  otherwise the id is made from the title or text, never from a path. Ids contain only lowercase
  letters, digits and hyphens, so a name like `../../etc/passwd` can never leave the library's
  question folder.
- **Explicit category not in the taxonomy** (e.g. `category: finance`): treated as no category
  and guessed by keyword; the status says the file's category was not recognized.
- **Category given by name or with underscores** (`People management`, `people_management`):
  matched to the taxonomy id.
- **Category given without subcategory**: the subcategory is guessed by keyword within that
  category, else the category's first subcategory, marked as a guess.
- **A CSV with quoted cells, commas and line breaks inside quotes, a byte-order mark, or
  semicolon-free lists**: parsed as standard CSV; list columns (tags, levels, signals,
  follow-ups, tracks) split on `;`.
- **A CSV without a `text` or `question` column**: one error for the file naming the missing
  column.
- **Two imports on the same day from the same source**: the second collection gets a numeric
  suffix in its id; both keep their names.

## Requirements *(mandatory)*

### Functional Requirements

**Entry and steps**

- **FR-001**: The Question bank header MUST show an Import action next to Add question that
  opens the Import screen (reversing D-045).
- **FR-002**: The Import screen MUST show three steps (Choose source, Review, Done), mark the
  current one for sight and screen readers, and offer a way back to the Question bank.

**Choose source**

- **FR-003**: The person MUST be able to choose one or several files, a folder (every file at
  any depth), or drop files on a drop zone; the chosen files are listed by name before reading.
- **FR-004**: Supported files are `.md`, `.yaml`, `.yml`, `.json` and `.csv`. Other files and
  hidden files or folders (name starting with `.`) MUST NOT be read; other files are listed as
  skipped, hidden ones are ignored.
- **FR-005**: The step MUST show the accepted file formats inline: the Markdown question format
  (the same as files in the library), the YAML/JSON list shape, and the CSV columns.
- **FR-006**: Pasting text for AI extraction is NOT part of this feature; the step says it
  arrives with the AI features in M3.

**Reading (untrusted input)**

- **FR-007**: Markdown files MUST be read as one question each, with front matter in YAML only
  (any other front matter language is an error, never executed) and the question text below it.
- **FR-008**: YAML and JSON files MUST be read as a list of question objects, an object with a
  `questions` list, or one question object. JSON is read as plain data; YAML as plain data with
  no custom types.
- **FR-009**: CSV files MUST be read with a standards-following CSV parser: a header row (names
  matched case-insensitively), then one question per row. List columns split on `;`.
- **FR-010**: Accepted question fields in every format: `text` (or `question`), `title`,
  `category` (or `type`), `subcategory`, `tracks`, `levels`, `difficulty`, `tags`, `signals`,
  `follow_ups` (or `followUps`), `id`. Unknown fields are ignored.
- **FR-011**: Limits: a file over 1 MB is an error row and is not read; a batch is limited to
  200 files, 5 MB of text in all and 1,000 questions; a batch over these limits is refused with
  a message naming the limit.
- **FR-012**: Every problem MUST be listed as an error naming the source file (path relative to
  the chosen folder), the row (CSV, counting the header as row 1) or item (YAML/JSON list,
  counting from 1) when there is one, the field when there is one, and a plain message. Values
  are checked with the same rules as questions loaded from the library (known levels, tracks,
  difficulty; non-empty text).

**Review**

- **FR-013**: Each question found MUST appear as a row with a checkbox, its title, a category ›
  subcategory picker listing every taxonomy category and subcategory, and a status.
- **FR-014**: Category guess, in order: (1) an explicit category (by id, name, or with `_` for
  `-`) and subcategory from the file; (2) a keyword match of the question's title, text and tags
  against taxonomy category and subcategory names and ids (plus a small list of synonyms per
  subcategory); (3) none: "Needs a category". The status says which ("from file", "guessed",
  "needs a category").
- **FR-015**: Duplicate detection MUST compare normalized text (lower case, punctuation and
  symbols removed, whitespace collapsed) of each row's question text against every existing
  question's text and title and against earlier rows of the batch. A duplicate row MUST start
  unchecked and name what it matches.
- **FR-016**: Rows with a category and no duplicate start checked; rows needing a category
  start unchecked and cannot be checked until a category is chosen; error rows cannot be
  checked.
- **FR-017**: The primary action reads "Import N questions" where N is the number of checked
  rows, is disabled at zero, and Back returns to step 1 keeping the chosen files.
- **FR-018**: Nothing MUST be written to the library before the person confirms.

**Confirm**

- **FR-019**: On confirm, the app MUST write one Markdown question file per checked row into
  `questions/<category>/<subcategory>/` of the library, in the format the app writes when adding
  a question, with `source: imported`, and validated by the same rules as files loaded from the
  library before anything is written.
- **FR-020**: Each imported question MUST get an id not used by any existing question or file,
  made from its explicit id (if well formed) or else its title or text; ids are lowercase
  letters, digits and hyphens only. No import may replace or override an existing question.
- **FR-021**: The confirm MUST be all or nothing: if any row fails validation or a write fails,
  no question file or collection from this batch remains, and the error names the row.
- **FR-022**: On success the app MUST create a hand-made collection listing the imported
  question ids in review order, named "Imported: <source> (<YYYY-MM-DD>)" where source is the
  chosen folder's name, the single file's name, or "<first file> and N more"; its description
  says how many questions came from which source.
- **FR-023**: The Done step MUST show the number imported, the numbers skipped as duplicates,
  with errors, left unchecked, and files skipped (only those that are not zero), the library folders written,
  "View in question bank" (opening the new collection) and "Import more".
- **FR-024**: The Question bank MUST list imported questions with source "imported" right after
  the import (the index is reloaded before the Done step shows).

**Accessibility**

- **FR-025**: Every control has a label (checkbox "Import <title>", picker "Category for
  <title>"); feedback is announced in a status region; the screen works at 360 px wide.

### Key Entities

- **Import file**: a file the person chose: its path relative to the chosen folder (or its
  name), its text, its size.
- **Import row**: one question found, or one problem: source file and row/item, the question
  fields read, the category guess and how it was made, duplicate match, errors.
- **Import batch**: the reviewed rows the person confirmed, with the source label; produces
  question files and one collection.

## Success Criteria *(mandatory)*

- **SC-001**: A person can import a 50-question CSV, review it and see the questions in the
  Question bank in under 2 minutes, with no more than one category change per wrong guess.
- **SC-002**: Re-importing the same file a second time flags every row as a duplicate (0 checked
  by default).
- **SC-003**: Every unimportable entry in the sample files (bad row, invalid file, unsupported
  file) appears on the Review step with its file and row; none disappears silently.
- **SC-004**: Every file written by an import loads back in the Question bank without a load
  issue, and no existing question file changes.
- **SC-005**: Crafted inputs (code-running front matter, path-like ids and names, oversized files)
  produce error rows or refusals and never write outside the library's `questions/` and
  `collections/` folders.

## Assumptions

- Duplicate detection is exact after normalization (the wireframe's open question 5): no
  embeddings or fuzzy matching in v1.
- Imported files keep only the known question fields; unknown keys from the source are not
  carried over (unlike hand edits of library files, D-047).
- A folder on the server's disk cannot be named directly; the browser's file and folder pickers
  are the only way in.
- The collection is hand-made (kind `hand`), so the person can rename it and remove questions
  from it like any collection they made.
- Imported questions are written into their category › subcategory folders (the 002/003 layout),
  not a dated `questions/imported/<date>/` folder as the wireframe's done step shows.
- Signals and follow-ups are not generated for imported questions (that needs AI, M2+).
