# Feature Specification: Content library

**Feature Branch**: `002-content-library`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Feature 002-content-library. File schemas (question, taxonomy, scale, rubric, persona, collection) validated at load; a loader, a file watcher and an in-memory index; merge of built-in content (repo `content/`) and the user's library folder; validation errors that name the file and the field; seed content: the taxonomy, the level scale and about 40 original starter questions across all categories and both tracks (EM and IC). Read-only access for the 003 question-bank screen: list with filters and search, get by id, taxonomy with counts, scale, load issues. No UI in this feature."

## Clarifications

### Session 2026-12-21

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: Where does the "technical depth" interview type (walk me through a system you built) live,
  given the wireframe taxonomy has no such chip? → A: A seventh System design subcategory,
  "Technical deep dive" (`deep-dive`); no new category. The five wireframe categories stay the
  source of truth.
- Q: Are "product and cross-functional" and "leadership and strategy" separate categories? → A:
  No. They map onto existing wireframe subcategories: People management › Stakeholders and
  Behavioral › Collaboration for cross-functional work; Behavioral › Leadership and People
  management › Strategy for leadership and strategy. Seed questions cover each of these.
- Q: Which file format do rubrics and personas use, given the wireframes README says YAML for both
  and the architecture says Markdown for both? → A: Rubrics are YAML (`rubrics/<id>.yaml`, pure
  structured data); personas are Markdown with front matter (`personas/<id>.md`), because the body
  is prose describing the character.
- Q: What may an id look like, and what happens when a file has no id? → A: Ids are lowercase
  letters, digits and single hyphens (`people-underperformer`). A file without an id takes its
  file name, lowercased with spaces and other separators turned into hyphens; an explicit id
  in the wrong form is an error on `id`.
- Q: What does a question's `levels` list mean when filtering by level? → A: It lists the levels
  the question suits; an empty list means every level. Filtering by a level returns questions
  that list it or list none.

## User Scenarios & Testing *(mandatory)*

The "user" here is the person preparing for interviews, who owns the library folder and edits
its files by hand or with git, and the later screens (question bank, import, practice) that read
the library through the app server. This feature has no screen of its own: its behavior is seen
through the files and through the app server's read-only answers.

### User Story 1 - Built-in starter content is ready on first launch (Priority: P1)

The person installs the app and starts it with an empty (or missing) library folder. Without
writing a single file, the app already knows the question taxonomy (Behavioral, People
management, System design, Coding, Open-ended, each with its subcategories), the app's level
scale (EM track: EM, Senior EM, Director, Sr Director; IC track: Senior, Staff, Senior Staff,
Principal) and about 40 starter questions spread over every category and both tracks.

**Why this priority**: the question bank (003) and every practice feature need questions to
exist. Without seed content a new user faces an empty app.

**Independent Test**: start the server with an empty temporary library and ask it for the
taxonomy, the scale and the question list.

**Acceptance Scenarios**:

1. **Given** an empty library folder, **When** the app loads content, **Then** it reports the
   five categories with their subcategories, the two-track level scale, at least 40 questions
   and no load issues.
2. **Given** the built-in content, **When** questions are counted per category, **Then** every
   category has at least 4 questions, and at least 10 questions target each track.
3. **Given** a built-in question file opened in a text editor, **When** the person reads it,
   **Then** it is plain Markdown with a short front matter block (id, category, subcategory,
   tracks, levels, tags, difficulty, follow-ups, signals) and the question text below it.
4. **Given** the library folder does not exist, **When** the app loads content, **Then** only
   built-in content is shown and no error is reported.

---

### User Story 2 - Hand-written questions in the library appear in the app (Priority: P1)

The person writes a Markdown file in `questions/<category>/<subcategory>/` of the library folder
with the documented front matter. The app lists it with the built-in questions. If the file has
the same id as a built-in question, the person's file replaces the built-in one. The person can
also extend the taxonomy with a `taxonomy.yaml` in the library (a new category or subcategory)
without copying the built-in one.

**Why this priority**: files are the source of truth (constitution IV). Questions the person
writes must count exactly like built-in ones.

**Independent Test**: put question files and a taxonomy file in a temporary library, load
content, and check the merged list.

**Acceptance Scenarios**:

1. **Given** a valid question file in the library, **When** content loads, **Then** the question
   is listed with its origin marked as the library and its source as "mine" unless the file says
   otherwise.
2. **Given** a library question whose id equals a built-in question's id, **When** content loads,
   **Then** only the library version is listed for that id.
3. **Given** a library `taxonomy.yaml` that adds a subcategory to "System design" and a new
   category "Product sense", **When** content loads, **Then** both appear alongside all built-in
   categories and subcategories, and questions may use them.
4. **Given** a question file without an `id`, **When** content loads, **Then** its id is the
   file name without the extension.

---

### User Story 3 - Mistakes in files are reported by file and field, never silently dropped (Priority: P1)

The person makes a mistake while editing: a misspelled category, a missing question text, a
`tracks` value that is not EM or IC, broken YAML. The app does not crash and does not quietly
ignore the file. It keeps every valid file loaded and lists each problem with the file path, the
field and a plain-language message.

**Why this priority**: hand-editing files is the core workflow. Silent loss of a question, or
an app that refuses to start because of one typo, would break trust.

**Independent Test**: load a library with one valid and several broken files and check the
issue list and the loaded questions.

**Acceptance Scenarios**:

1. **Given** a question with `category: behavioural` (not in the taxonomy), **When** content
   loads, **Then** the question is not listed and an issue names the file, the field `category`
   and the known categories.
2. **Given** a question file whose front matter is not valid YAML, **When** content loads,
   **Then** an issue names the file and says the front matter cannot be read, and other files
   still load.
3. **Given** a question with `tracks: [manager]`, **When** content loads, **Then** an issue names
   the file and the field `tracks.0` and lists the allowed values.
4. **Given** two library question files with the same id, **When** content loads, **Then** the
   first (by path order) is kept and an issue on the second names both files.
5. **Given** a collection listing a question id that does not exist, **When** content loads,
   **Then** the collection still loads without that id, and a warning names the collection file
   and the field holding the unknown id.
6. **Given** a `taxonomy.yaml` or `scale.yaml` in the library that is invalid, **When** content
   loads, **Then** an issue names that file and field and the built-in taxonomy or scale is used
   unchanged.

---

### User Story 4 - The question bank can list, filter, search and open questions (Priority: P2)

The question-bank screen (feature 003) asks the app server for questions filtered by category,
subcategory, track, level, tag, difficulty or source, and by a free-text search over title, text
and tags. It opens one question by id with all its fields (text, signals, follow-ups, file path).
It reads the taxonomy with question counts per category and subcategory, the level scale, and the
current list of load issues.

**Why this priority**: it is the contract the next feature builds on; it has no value until 003
shows it, so it follows the loading stories.

**Independent Test**: call the read-only endpoints against a fixture library and check the
answers.

**Acceptance Scenarios**:

1. **Given** the seed content, **When** questions are requested with category "coding",
   **Then** only coding questions are returned, ordered by subcategory (taxonomy order) then
   title.
2. **Given** the seed content, **When** questions are searched for "rate limit", **Then** every
   returned question contains both words in its title, text or tags, ignoring case.
3. **Given** an unknown question id, **When** it is requested, **Then** the answer is "not
   found" with a plain message.
4. **Given** the seed content, **When** the taxonomy is requested, **Then** each category and
   subcategory carries its question count, and the counts add up to the total.
5. **Given** a filter value that is not allowed (for example track "manager"), **When**
   questions are requested, **Then** the answer is an invalid-request error naming the parameter.

---

### User Story 5 - Edits on disk show up without restarting (Priority: P2)

While the app runs, the person edits a question in their editor, adds a file, deletes one, or
runs `git pull` in the library folder. Within about a second the app's answers reflect the files
on disk, including any new or resolved issues. Changing the library folder in Settings loads
the new folder's content.

**Why this priority**: a stale index forces restarts and makes file editing feel broken, but the
app is usable without it, so it follows the loading stories.

**Independent Test**: load content, change files, trigger the change notification, and check
the reloaded answers; one test uses real file watching.

**Acceptance Scenarios**:

1. **Given** the app is running, **When** a question file in the library is edited, **Then**
   the next answer after the reload shows the edited text.
2. **Given** many files change at once (a `git pull`), **When** the changes arrive within a short
   burst, **Then** content reloads once after the burst, not once per file.
3. **Given** a reload fails part way (for example a file vanishes while it is read), **When** the
   reload finishes, **Then** the app keeps answering from a complete, consistent index.
4. **Given** the library folder is changed in Settings, **When** the change is saved, **Then**
   content from the new folder is listed and the old folder is no longer watched.

### Edge Cases

- The library folder does not exist, or exists but has no `questions/` folder: only built-in
  content, no issue.
- A file has a front matter block but an empty body: issue on field `text`.
- A file has no front matter at all: issue on the file, "missing front matter".
- Files other than `.md` under `questions/` (images, `.DS_Store`, editor swap files) are ignored.
- Hidden files and folders (names starting with `.`) are ignored.
- A question's folder does not match its front matter category: the front matter wins; the
  folder is only for organization (import writes to `questions/imported/<date>/`).
- A question names a level that is not on the scale (for example `l6`): issue on `levels.N`.
- A question references a rubric that does not exist: issue on `rubric`.
- A library question overrides a built-in one but is itself invalid: the issue is reported and
  the built-in question stays listed, so nothing disappears because of a typo.
- A collection has both a list of ids and a saved filter, or neither: issue on the file.
- A file is unreadable (permissions): issue on the file, other files load.
- Unknown extra front matter keys (for example from another notes tool) are ignored and kept in
  the file.

## Requirements *(mandatory)*

### Functional Requirements

**Files and schemas**

- **FR-001**: The app MUST read content from two roots: the built-in content folder shipped with
  the app and the user's library folder (from the Settings library setting). Both use the same
  layout: `taxonomy.yaml`, `scale.yaml`, `questions/**/*.md`, `collections/*.yaml`,
  `rubrics/*.yaml`, `personas/*.md`.
- **FR-002**: A question file MUST be Markdown with YAML front matter. Front matter fields: `id`
  (optional, defaults to the file name turned into an id; ids are lowercase letters, digits and
  single hyphens), `title` (optional, defaults to the first line of the
  text), `category` and `subcategory` (required, must exist in the taxonomy), `tracks` (`em`,
  `ic`; defaults to both), `levels` (scale level ids; empty means any level), `difficulty`
  (`easy`, `medium`, `hard`; optional), `tags`, `follow_ups`, `signals` (lists of text; default
  empty), `rubric` (optional, must name an existing rubric), `source` (`built-in`, `mine`,
  `imported`, `ai`; optional), and for coding questions `starter_code` and `tests` (optional).
  The Markdown body is the question text and MUST NOT be empty.
- **FR-003**: The taxonomy file MUST list categories, each with an id, a display name, an optional
  description and an ordered list of subcategories (id and name). Ids are lowercase words joined
  by hyphens.
- **FR-004**: The scale file MUST list two tracks, `em` and `ic`, each with an ordered list of
  levels (id, display name, a one-line summary of the bar at that level). Level ids are
  lowercase words joined by underscores, as in the wireframe file format (`em`, `senior_em`,
  `sr_director`, `senior_staff`).
- **FR-005**: A rubric file MUST hold an id (defaults to the file name), a name, the categories it
  applies to, and one or more dimensions (id, name, description, and optional expectations per
  scale level).
- **FR-006**: A persona file MUST be Markdown with front matter: id (defaults to the file name),
  name, kind (`interviewer` or `coach`), pushback (`low`, `medium`, `high`), and optional voice;
  the body describes how the persona behaves.
- **FR-007**: A collection file MUST hold an id (defaults to the file name), a name, an optional
  description, a kind (`hand`, `coach`, `import`, `smart`), and exactly one of: a list of
  question ids, or a saved filter using the same filter fields as the question list.
- **FR-008**: Unknown extra keys in any file MUST be ignored, not reported and not removed.

**Loading, merging and validation**

- **FR-009**: Every file MUST be validated against its schema when loaded. Each problem MUST be
  reported as an issue with the file path, the origin (built-in or library), the field path (or
  "(file)" for whole-file problems), a plain-language message and a severity (error or warning).
  All problems in a file are reported, not only the first.
- **FR-010**: A file with an error MUST NOT enter the index; every other file MUST still load.
  Warnings (unknown question ids or filter values in a collection) leave the file loaded; unknown
  ids are left out of the collection.
- **FR-011**: Questions, rubrics, personas and collections MUST be merged by id: a valid library
  file replaces the built-in file with the same id. Two files with the same id in the same root
  MUST produce an error on the later file (by sorted path) naming the earlier one.
- **FR-012**: The library taxonomy MUST extend the built-in one: categories and subcategories are
  merged by id, library names and descriptions win, new ones are appended in file order.
- **FR-013**: A library `scale.yaml` MUST replace the built-in scale as a whole when valid.
- **FR-014**: References MUST be checked after merging: question category, subcategory, levels
  and rubric; rubric categories and expectation levels; collection question ids and filter
  values.
- **FR-015**: Each question MUST record its origin (built-in or library), its path relative to
  its root and its absolute file path. Its source defaults to `built-in` for built-in files and
  `mine` for library files.
- **FR-016**: The index MUST be rebuilt from the files alone, with no other stored state; a
  rebuild MUST produce the same result for the same files.

**Watching**

- **FR-017**: While the app runs, changes under either root MUST trigger a full reload; bursts of
  changes within a short quiet period (about 200 ms) MUST cause one reload.
- **FR-018**: Readers MUST always see a complete index: a new index replaces the old one only
  when its build has finished. A change that arrives during a reload MUST cause one more reload.
- **FR-019**: Saving a new library folder in Settings MUST reload content from the new folder and
  watch it instead of the old one.

**Read-only access for later screens**

- **FR-020**: The app server MUST offer a question list that accepts optional filters (category,
  subcategory, track, level, tag, difficulty, source, collection) and a free-text search (all
  words must match the title, text or tags, case-insensitive). A level filter matches questions
  that list that level or list no levels. The list MUST be ordered by
  taxonomy category order, then subcategory order, then title, and give each question's id,
  title, category, subcategory, tracks, levels, difficulty, tags, source, origin and path.
- **FR-021**: The app server MUST return one question by id with all fields, including text,
  signals, follow-ups, rubric, coding fields and file path, or a "not found" error.
- **FR-022**: The app server MUST return the merged taxonomy with the number of questions per
  category and per subcategory, the level scale, and the current list of load issues.
- **FR-023**: Invalid filter values MUST be rejected with an invalid-request error naming the
  parameter.

**Seed content**

- **FR-024**: The built-in content MUST include the taxonomy with five categories from the
  wireframes and their subcategories: Behavioral (Leadership, Conflict, Failure, Ownership,
  Ambiguity, Collaboration), People management (Hiring, Performance, Growth & mentoring, Org
  design, Strategy, Stakeholders), System design (Storage, Messaging, Real-time, Search, APIs &
  rate limits, Data pipelines, Technical deep dive), Coding (Arrays & strings, Intervals, Trees,
  Graphs, DP, Concurrency) and Open-ended (Intro & pitch, Why us, Career story, Questions for
  them). The product's interview types map onto it: leadership and strategy (Behavioral ›
  Leadership, People management › Strategy), product and cross-functional work (People
  management › Stakeholders, Behavioral › Collaboration), technical depth (System design ›
  Technical deep dive).
- **FR-025**: The built-in content MUST include the level scale (EM: EM, Senior EM, Director, Sr
  Director; IC: Senior, Staff, Senior Staff, Principal) with a one-line bar per level.
- **FR-026**: The built-in content MUST include about 40 original questions (at least 40), each
  with signals and follow-ups, covering every category, both tracks and a range of levels and
  difficulties, and loading with zero issues.

### Key Entities

- **Question**: one interview question; a Markdown file with front matter. Identified by id;
  placed in a category and subcategory; targets tracks and levels; carries signals (what a good
  answer shows), follow-ups and tags; has an origin and a source.
- **Taxonomy**: the ordered categories and their subcategories; built-in, extendable by the
  library.
- **Level scale**: the app's two ladders (EM, IC) of ordered levels with a one-line bar each.
- **Rubric**: grading dimensions with optional per-level expectations, for some categories.
  Schema only in this feature; grading arrives in 007.
- **Persona**: an interviewer or coach character with pushback and voice settings. Schema only;
  used from 006.
- **Collection**: a named list of question ids or a saved filter.
- **Load issue**: one problem in one file: file, origin, field, message, severity.
- **Content index**: the in-memory, merged, validated view of both roots, rebuilt from files.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user with an empty library sees at least 40 starter questions across all five
  categories and both tracks, with zero load issues.
- **SC-002**: 100% of the deliberately broken fixture files produce an issue that names the file
  and the field; none of them crashes loading or hides a valid file.
- **SC-003**: Content from 1,000 question files loads in under 2 seconds on the developer
  machine.
- **SC-004**: After a file is saved, the app's answers reflect it within 1 second.
- **SC-005**: The content tests add no more than 5 seconds to the full test run.

## Assumptions

- No screen is built here; the question bank (003) and import (004) build the UI on these
  answers. Writing files (add, edit, import) belongs to 003 and 004.
- Rubric and persona files get schemas and loading now; built-in rubrics and personas are added
  by the features that use them (006, 007).
- Practice history (scores, attempts, "never practiced") does not exist yet; smart collections
  that depend on it are completed in 003 and later.
- Content is small (hundreds to a few thousand files), so a full reload on change is fast enough.
- The library setting and its config file come from feature 001.
