# Feature Specification: History

**Feature Branch**: `008-history`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Feature 008-history (roadmap M2, last feature before the M2 gate):
sessions list grouped by week, filters, transcript search, session detail, compare attempts on a
question. Screens: `history` (Sessions tab only; Trends is M8) and `question` (the attempts card).
Sessions are 006's `sessions/<id>/session.md` (+ `scratchpad.md`) and 007's `feedback.md`. The
index is rebuildable from files and picks up hand edits. Session detail shows the transcript, the
scratchpad and a link to the report or 'Grade this session', and deletes the session folder after
confirmation (D-006). Question detail lists every attempt with date, signal and review highlights,
and compares two side by side. Fixture sessions with feedback seed the screenshot library so the
M2 gate captures History, session detail, feedback and a question with attempts, without AI calls.
Two headless journeys: history → filter/search → detail → feedback, and comparing two attempts."

## Clarifications

### Session 2026-12-21

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: Does a History row expand in place to show per-question scores (wireframe note 3), or open
  a session page? → A: The row opens a session page (`/history/<id>`), which shows the transcript,
  the per-question scores, the scratchpad and the report link; rows do not expand. The brief asks
  for a session detail anyway, and one place for per-question detail keeps the list simple.
- Q: Are sessions grouped by plan week (wireframe) or by calendar week, and when does a week
  start? → A: Calendar weeks starting Monday, local time, labeled "This week", "Last week", then
  "Week of <Mon d>"; plan weeks replace them once plans exist (M4).
- Q: How does Delete ask for confirmation: a browser dialog or an inline confirmation? → A: An
  inline confirmation on the session page ("Delete this session? Its transcript, notes and report
  are removed from your library." with "Delete session" and "Cancel"), like 007's "Grade again"
  (D-090); no browser dialog.
- Q: Which filters does History offer, given that a session's interview type is already its
  question category? → A: Type, subcategory of the asked questions (the brief's "category"),
  persona (wireframe note 2), grading (any, graded, not graded, one of the six signals) and a
  from/to date range. Role and plan filters wait for M3/M4.
- Q: What does transcript search look in? → A: The transcript (questions, follow-ups, answers,
  closing) and the asked questions' titles; every word must appear (any order, ignoring case and
  accents). The scratchpad is not searched: the brief scopes search to transcripts.

## User Scenarios & Testing *(mandatory)*

The user is the person preparing for interviews. Features 006 and 007 let them run typed mock
interviews and grade them; each session is a folder of plain files in their library. This feature
gives them the record: a list of every session they have done, grouped by week, that they can
filter and search; a page per session with its transcript and notes; and, on each question, every
attempt they made at it, two of which they can compare side by side.

### User Story 1 - Browse every past session by week (Priority: P1)

The person opens History and sees every saved session, newest first, grouped under week headings
("This week", "Last week", "Week of Nov 30"). Each row shows the date, the interview type, the
level, the persona, how many questions were asked, the hiring signal when the session has been
graded (otherwise "Not graded") and how long it lasted.

**Why this priority**: The list is the entry point to everything else in this feature; without it
past sessions are only folders on disk.

**Independent Test**: Put three session folders (two graded, one not) from different weeks in a
library, open History, and check the week headings, the order and every field of a row.

**Acceptance Scenarios**:

1. **Given** sessions from this week, last week and three weeks ago, **When** the person opens
   History, **Then** they appear newest first under "This week", "Last week" and "Week of <Monday's
   date>" headings, weeks starting on Monday.
2. **Given** a graded session, **When** it is listed, **Then** its row shows the date, type,
   level, persona, number of questions asked, the hiring signal label (for example "Lean hire") and
   the duration in minutes.
3. **Given** a session with no report, **When** it is listed, **Then** its row says "Not graded".
4. **Given** a session that is still running or was interrupted, **When** it is listed, **Then**
   its row says so ("In progress" or "Interrupted") instead of a duration.
5. **Given** no sessions at all, **When** the person opens History, **Then** they see an empty
   state that points to Practice.
6. **Given** the History screen, **When** the person looks at its tabs, **Then** Sessions is
   selected and Trends shows that it arrives in M8.

---

### User Story 2 - Filter and search the record (Priority: P1)

The person narrows the list by interview type, question subcategory, persona, grading (a
particular hiring signal, any graded, or not graded) and a date range, and searches the words they
said or heard across all transcripts. Each search result shows a snippet around the match. The
filters and the search are part of the page address, so reloading or sharing the address keeps
them.

**Why this priority**: Finding "the time I talked about the on-call rotation" is the main reason
to keep a record.

**Independent Test**: With a handful of sessions, apply each filter alone and together, search a
phrase that occurs in one transcript, check the result and its snippet, then reload the page and
check the same view comes back.

**Acceptance Scenarios**:

1. **Given** sessions of two types, **When** the person picks one type, **Then** only sessions of
   that type are listed and the address records the choice.
2. **Given** a type is picked, **When** the person opens the subcategory filter, **Then** it
   offers that type's subcategories, and picking one lists only sessions that asked at least one
   question from it.
3. **Given** graded and ungraded sessions, **When** the person picks "Not graded", "Graded" or a
   specific signal, **Then** only matching sessions are listed.
4. **Given** a date range, **When** applied, **Then** only sessions started on or between those
   days (local time) are listed.
5. **Given** a search for words that appear in one transcript, **When** the search runs, **Then**
   that session is listed with a snippet of the surrounding text with the matched words marked,
   and sessions without the words are not listed.
6. **Given** filters and a search in the address, **When** the page is reloaded, **Then** the same
   filters, search and results show.
7. **Given** filters that match nothing, **When** applied, **Then** the screen says no session
   matches and offers "Clear filters".

---

### User Story 3 - Open a session (Priority: P1)

From a row the person opens the session's page. It shows the session facts, the full transcript
in order (each question, the interviewer's follow-ups and their answers), the scratchpad, and
either a link to the feedback report (with the hiring signal) or "Grade this session" when there
is no report yet. From there they can also delete the session.

**Why this priority**: Rereading what you actually said is the point of a record, and it is the
step between the list and the report.

**Independent Test**: Open a seeded graded session from History, check the transcript sections,
the scratchpad text and the "See feedback report" link reaching the report; open an ungraded one
and check that "Grade this session" starts grading.

**Acceptance Scenarios**:

1. **Given** a saved session, **When** the person opens it, **Then** they see its type, level,
   persona, date, duration and status, and one section per question with the question, every
   follow-up and every answer in order, then the closing.
2. **Given** a graded session, **When** its page shows, **Then** each question section shows that
   question's score and the page links to the feedback report.
3. **Given** an ungraded session that has an answer, **When** the person presses "Grade this
   session", **Then** the feedback screen opens and grading starts.
4. **Given** a session with scratchpad notes, **When** its page shows, **Then** the notes show as
   written; without notes the page says the scratchpad was empty.
5. **Given** a question asked in other sessions too, **When** its section shows, **Then** it links
   to that question's attempts.

---

### User Story 4 - Compare attempts at one question (Priority: P2)

On a question's page, "Your attempts" lists every session that asked it, newest first, with the
date, the persona, the session's hiring signal, this question's score and its review highlights
when the session was graded, each linking to its report. The person selects two attempts and sees
them side by side: their answers (with follow-ups) and the score, strengths and gaps of each.

**Why this priority**: Seeing whether an answer got better is the feedback loop across sessions;
it builds on the list and the reports.

**Independent Test**: Seed two graded sessions that asked the same question, open the question,
check both attempts and their highlights, select both and check the side-by-side answers, scores,
strengths and gaps.

**Acceptance Scenarios**:

1. **Given** a question asked in three sessions, **When** the person opens it, **Then** "Your
   attempts" lists three attempts, newest first, each with date, persona, signal (or "Not
   graded"), the question's score when graded and a link to its report or session.
2. **Given** a graded attempt, **When** it is listed, **Then** its review highlights (strong,
   vague, filler) show as quotes.
3. **Given** two selected attempts, **When** the person compares them, **Then** both show side by
   side (stacked on a narrow screen), older on the left, each with the answers and follow-ups for
   that question and, when graded, the score, strengths and gaps.
4. **Given** a question never practiced, **When** the person opens it, **Then** "Your attempts"
   says it has not been practiced yet and links to practicing it.
5. **Given** fewer than two attempts, **When** the card shows, **Then** comparing is not offered.

---

### User Story 5 - Delete a session (Priority: P3)

History is kept forever, but the person can delete one session. On the session page they press
Delete, confirm, and the session folder (transcript, scratchpad and report) is removed; they land
back on History with a message saying what was deleted.

**Why this priority**: Pruning is rare but must be possible (D-006).

**Independent Test**: Delete a seeded session through its page, confirm, and check the folder is
gone and the list no longer shows it; cancel once and check nothing changed.

**Acceptance Scenarios**:

1. **Given** a finished session, **When** the person presses Delete and confirms, **Then** its
   folder is removed and History shows "Deleted the session from <date>".
2. **Given** the confirmation, **When** the person cancels, **Then** nothing is removed.
3. **Given** a session that is still running or being graded, **When** delete is requested,
   **Then** it is refused with a message saying why.

---

### User Story 6 - The record follows the files (Priority: P2)

The person edits a session file or report by hand, copies sessions in from another machine, or
deletes a folder outside the app. The next time they look at History, a session page or a
question's attempts, the change shows without restarting the app. A session file that no longer
validates is listed in a notice naming the file and the field instead of disappearing silently.

**Why this priority**: Files are the source of truth (constitution IV); the record must never
disagree with them.

**Independent Test**: Load History, then change a report's signal in `feedback.md`, add a copied
session folder, and break another session's front matter; reload and check all three changes.

**Acceptance Scenarios**:

1. **Given** a hand edit to `feedback.md` or `session.md`, **When** History is loaded again,
   **Then** the row reflects the edit.
2. **Given** a session folder added or removed outside the app, **When** History is loaded again,
   **Then** it appears or disappears.
3. **Given** a session file that does not validate, **When** History loads, **Then** the session
   is left out of the list and a notice names the file and the field.
4. **Given** a report that does not validate, **When** its session is listed, **Then** the row
   says the report cannot be read instead of a signal.

---

### Edge Cases

- No library folder chosen: History shows the same empty state, pointing to Settings to choose a
  library.
- A session asks a question that has since been deleted from the content: the session still lists
  and shows the recorded title; the attempts card only exists for questions that exist.
- The same question asked twice in one session (hand edit): each occurrence is a separate attempt.
- A session with no answered questions: listed, "Not graded", and its page shows no Grade button
  but the reason (nothing to grade).
- Search with only spaces or punctuation: treated as no search.
- A search term occurring many times in one transcript: one snippet, around the first match.
- Date range with "from" after "to": nothing matches; the screen still offers "Clear filters".
- An unknown filter value in the address (a deleted persona, a misspelled signal): ignored for
  options it cannot match, and the result is simply empty for an unknown value; no error.
- A session id in the address that does not exist (deleted): the session page says it was not
  found and links back to History.
- Hundreds of sessions: the list and search stay responsive (see SC-002).
- A session ended during this app run is listed at once, without waiting for a file watcher.

## Requirements *(mandatory)*

### Functional Requirements

**Record and index**

- **FR-001**: The system MUST build the session record from the library's `sessions/` folders
  alone (each `session.md`, plus `scratchpad.md` and `feedback.md` when present); nothing else is
  stored, and the record can always be rebuilt from the files.
- **FR-002**: Every read of the record MUST reflect the files as they are at that moment: added,
  removed and edited sessions and reports (including hand edits and sessions written during this
  run) show without restarting the app.
- **FR-003**: A `session.md` that fails validation MUST be left out of the list and reported in a
  notice naming the file and the field; a `feedback.md` that fails validation MUST mark the
  session's report as unreadable.

**Sessions list (History, Sessions tab)**

- **FR-004**: History MUST list every session newest first (by start time), grouped by calendar
  week starting Monday in local time, with headings "This week", "Last week", then "Week of
  <Mon d>" (year added when not the current year).
- **FR-005**: Each row MUST show the local date, the interview type, the level, the persona, the
  number of questions asked, the hiring signal label when graded ("Not graded" when not, "Report
  unreadable" when invalid), and the duration in whole minutes (at least 1) for ended sessions or
  the status ("In progress", "Interrupted") otherwise; the row MUST open the session page.
- **FR-006**: History MUST offer two tabs: Sessions (selected) and Trends, which shows that trends
  arrive in M8.
- **FR-007**: With no sessions, History MUST show an empty state linking to Practice (or to
  Settings when no library folder is chosen).

**Filters and search**

- **FR-008**: The person MUST be able to filter by interview type, by question subcategory (the
  subcategories of the chosen type, or of all types when none is chosen), by persona, by grading
  (any, graded, not graded, or one of the six hiring signals) and by a from/to date range
  (inclusive, local days). Filters combine with AND. Only values present in the record are
  offered for type, subcategory and persona.
- **FR-009**: A session matches a subcategory when at least one of its asked questions belongs to
  it in the current content.
- **FR-010**: Search MUST match sessions whose transcript (questions, follow-ups, answers,
  closing) or question titles contain every word of the search, ignoring case and accents; each
  result MUST show one snippet of at most about 200 characters around the first match with the
  matched words marked.
- **FR-011**: The filters and the search MUST be kept in the page address (query string), so
  reload, back/forward and shared links restore them; changing them MUST NOT add a browser history
  entry per keystroke.
- **FR-012**: When nothing matches, History MUST say so and offer "Clear filters".

**Session page**

- **FR-013**: The session page MUST show the type, level, persona, start date and time, duration,
  status and the file path of `session.md`.
- **FR-014**: The session page MUST show the transcript as one section per asked question (title,
  question, follow-ups and answers labeled by speaker, in order) and the closing, with the
  question's score when the session is graded.
- **FR-015**: The session page MUST show the scratchpad text as written, or say it was empty.
- **FR-016**: When a report exists, the session page MUST show its hiring signal and link to the
  feedback screen ("See feedback report"); when none exists and the session can be graded, it MUST
  offer "Grade this session", which opens the feedback screen and starts grading; when it cannot be
  graded, it MUST say why.
- **FR-017**: Each question section MUST link to that question's attempts when the question
  exists in the content.

**Delete**

- **FR-018**: The session page MUST offer Delete, which after an inline confirmation ("Delete
  session" / "Cancel") removes the whole session folder and returns to History with a status message naming the deleted session.
- **FR-019**: Deleting MUST be refused (with a message) while the session is running or being
  graded, and for ids that are not session folders in the library.

**Attempts (question detail)**

- **FR-020**: The question page's "Your attempts" card MUST list every occurrence of the question
  in a session's asked questions, newest first, with the date, persona, level, the session's hiring
  signal (or "Not graded"), the question's score when graded, and a link to the report (graded) or
  the session page (not graded).
- **FR-021**: A graded attempt MUST show that question's review highlights from the report (quote
  and kind, with the note when present).
- **FR-022**: The person MUST be able to select exactly two attempts and compare them side by
  side (stacked below 640 px wide), the older first; each side shows the question's transcript
  entries (question, follow-ups, answers) and, when graded, the score, comment, strengths and gaps.
- **FR-023**: A question never asked MUST show "Not practiced yet" with a link to practice it
  (when its type can be practiced).

**Screens, accessibility, screenshots**

- **FR-024**: History, the session page and the attempts card MUST be keyboard and screen-reader
  usable (labeled filters, headings per week, list semantics, visible focus, status messages
  announced) and MUST work at 360 px wide, with one primary action per screen state.
- **FR-025**: The milestone screenshot run MUST capture History, a session page, a feedback report
  and a question with attempts from seeded fixture sessions, without any AI call.
- **FR-026**: No part of this feature MUST call an AI provider.

### Key Entities

- **Session record entry**: one session folder as the record sees it: id, start and end time,
  status, type, level, persona (ids and display names), asked questions (id, title, subcategory),
  duration, report state (none, ready with signal and per-question scores, unreadable) and the
  searchable transcript text.
- **History query**: type, subcategory, persona, grading, from, to, search words; all optional;
  the same values as the page address.
- **Search hit**: the snippet text and the marked ranges.
- **Attempt**: one asked occurrence of a question: session id, date, persona, level, question
  number, the transcript entries for that question, and when graded the session signal and the
  question's score, comment, strengths, gaps and highlights.
- **Week group**: the Monday that starts the week and the sessions in it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From History, the person reaches any past session's transcript in at most two
  actions (filter or search, then open).
- **SC-002**: With 500 sessions in the library, History (list or search) answers in under 1
  second on the developer machine.
- **SC-003**: A hand edit to a session or report shows on the next load of History in 100% of
  cases, without restarting the app.
- **SC-004**: Reloading a filtered, searched History address shows the same result list every
  time.
- **SC-005**: The person can see two attempts at the same question side by side in at most three
  actions from the question page.
- **SC-006**: The M2 gate screenshot run produces History, session page, feedback and question
  with attempts images with real-looking data and no AI call.

## Assumptions

- Calendar weeks replace the wireframe's plan weeks until plans exist (M4); weeks start on Monday.
- Coach chats, role and plan filters, plan tags, audio replay, export and the Trends charts are
  later milestones (M3, M4, M5, M8) and are not part of this feature; Today gets no history
  widget (M4).
- The "category" filter means the subcategory of the asked questions, since a session's interview
  type already is its category.
- The person's local time zone is the server's (both run on the same machine).
- Session and report formats are 006's and 007's, unchanged.
- The wireframe's expandable row is replaced by opening a session page, which also holds the
  per-question scores.
