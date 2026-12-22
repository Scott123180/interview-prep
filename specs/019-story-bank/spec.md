# Feature Specification: Story bank

**Feature Branch**: `019-story-bank`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature 019-story-bank (roadmap M6, last feature before the gate):
STAR stories as files, coverage matrix, story candidates from the inbox, rehearse a story. Screen
story-bank (wireframe notes 1-3: coverage matrix with gaps, STAR story editor stored as Markdown in
stories/, rehearse = tell the story in under two minutes, graded like an answer). Question detail
note 4 (matching stories ranked by fit), feedback 'Save as story' (deferred by D-099), inbox note 4
(personal documents produce story candidates and stay local), the coach's Story bank context
toggle, and the coach's pick suggesting a stale story or a coverage gap. Nothing the AI proposes is
saved without the person confirming."

## Clarifications

### Session 2026-12-22

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`
(D-302 to D-306).

- Q: Are the four STAR parts stored as front matter fields or as headed sections of the Markdown
  body? → A: Headed body sections (`## Situation`, `## Task`, `## Action`, `## Result`); the front
  matter holds the structured fields. The file reads like a story, and the app parses the four
  headings back (text before the first heading is kept as notes).
- Q: Does the app ship example stories? → A: No seed stories. Examples would show as false coverage
  in the matrix and in "Stories that fit"; the empty state explains what a story is instead.
- Q: Is "Save as story" prefilled by a new AI call or from the existing report? → A: From the report,
  deterministically: the grader's stronger outline is already built from the person's own answer
  (D-099's outline), so its STAR-labeled points map to the four parts with no extra call or cost.
- Q: How is a strong fit told from a partial one in the coverage matrix? → A: By the story's
  completeness, computed in code: strong = tagged, all four parts filled, quantified, not a draft,
  strength unset or 3+; partial = tagged but missing any of those. Drafts therefore count only as
  partial. One competency list per story keeps the file simple.
- Q: After a rehearsal, is the story's strength updated automatically from the AI score? → A: No.
  The report offers "Set strength to N" and the strength changes only on that press (constitution VI);
  `last_rehearsed` is a fact and is written automatically when the session ends with an answer.

## User Scenarios & Testing *(mandatory)*

A person preparing for behavioral and people-management rounds needs a handful of well-rehearsed
true stories that together cover what interviewers ask about: conflict, hiring, underperformance,
failure, influence and the company's own values. Today the Story bank screen says "Coming in M6".
This feature lets the person write stories in the Situation-Task-Action-Result shape as plain files,
see at a glance which competencies have a strong story, a weak one or none, turn a good mock answer
or a performance review into a story draft, and rehearse a story out loud with quick, specific
feedback. The rest of the app starts using the bank: a question shows the stories that fit it, the
coach can read the bank, plan items about stories lead to it, and the coach's pick can suggest
rehearsing a stale story or filling a gap.

### User Story 1 - Write and keep STAR stories as files (Priority: P1)

The person opens the Story bank, presses New story, fills in a title, the four STAR parts, the
competencies the story shows, the tracks (manager, individual contributor) and roles it suits, the
metrics it lands, and optionally a strength rating, then saves. The story is a readable Markdown file
in the library's `stories/` folder. Hand edits to the file show the next time the bank is opened.

**Why this priority**: Every other part of the feature reads stories; without them there is nothing
to cover, rehearse or suggest.

**Independent Test**: Create a story through the editor, find `stories/<slug>.md` in the library with
the fields in its front matter and the four parts as headed sections, edit the file by hand, reload
the bank and see the change.

**Acceptance Scenarios**:

1. **Given** an empty bank, **When** the person opens the Story bank, **Then** it says there are no
   stories yet, offers New story, and the coverage matrix lists every competency as a gap.
2. **Given** the editor, **When** the person saves a story with a title and at least one STAR part,
   **Then** a file `stories/<slug>.md` is written with the front matter fields and Situation, Task,
   Action and Result sections, and the person returns to the story with "Saved".
3. **Given** a story file edited by hand (a new competency added), **When** the bank is reloaded,
   **Then** the list and the matrix show the change without restarting the app.
4. **Given** a story file with an invalid field (a strength of 9), **When** the bank loads, **Then** the
   story is not listed and a notice names the file and the field.
5. **Given** the editor, **When** the person types, **Then** a hint shows the word count against a
   two-minute telling (about 300 words), names any empty STAR part, and warns when the result has no
   number.
6. **Given** a story, **When** the person deletes it and confirms, **Then** its file is removed.

---

### User Story 2 - See coverage and gaps (Priority: P1)

The Story bank shows a matrix of stories against competencies: the behavioral and people-management
subcategories of the taxonomy, plus the accepted values of the person's active roles. Each cell shows
a strong fit, a partial fit or nothing; each column shows how many stories cover it; competencies
with no story are called out as gaps and those with only partial stories as weak.

**Why this priority**: The matrix is the screen's first note and the reason a bank beats a notes
file: it tells the person which story to write next.

**Independent Test**: With three stories of known competencies and completeness, the matrix shows the
expected cells, counts, gaps and weak competencies, identical on every load.

**Acceptance Scenarios**:

1. **Given** a complete story (all four parts, a number in the result or a metric, not a draft, strength
   unset or 3+) tagged Conflict, **When** the matrix shows, **Then** the Conflict cell of that row is a
   strong fit and the Conflict column counts 1.
2. **Given** a story tagged Hiring that has no result, **When** the matrix shows, **Then** its Hiring
   cell is partial and Hiring is listed as weak ("Only partial stories for Hiring").
3. **Given** no story tagged Org design, **When** the matrix shows, **Then** "No story for Org design"
   is listed as a gap.
4. **Given** an active role with accepted values, **When** the matrix shows, **Then** each value is a
   column labeled with its name and the company.
5. **Given** filters (search text, competency, track, role), **When** the person sets them, **Then**
   the list and the matrix rows show only matching stories; with the IC track filter the
   people-management columns are hidden; with a role filter only that role's values are shown.

---

### User Story 3 - Save a mock answer as a story (Priority: P1)

On the feedback report, each per-question review has "Save as story". It opens the story editor
prefilled from that answer: the title from the question, the STAR parts from the stronger outline
that the grader built from the person's own answer, the competency from the question's
subcategory, the track from the session level. Nothing is written until the person presses Save.

**Why this priority**: The best stories are the ones the person has already told; this is the
fastest way to fill the bank and the deferred action of the feedback report (D-099).

**Independent Test**: From a graded fixture session, press Save as story, see the editor prefilled,
edit and save, and find the story file with `source: feedback` and the session it came from.

**Acceptance Scenarios**:

1. **Given** a graded report whose outline points are labeled Situation, Task, Action and Result,
   **When** the person presses Save as story, **Then** the editor opens with each part prefilled
   from the matching point, the question's subcategory as competency, and nothing saved yet.
2. **Given** outline labels that are not STAR words, **When** the editor opens, **Then** unmatched
   points are kept in Action with their labels, so no text is lost.
3. **Given** the prefilled editor, **When** the person leaves without saving, **Then** no file exists.
4. **Given** the person saves, **Then** the story records `source: feedback` and the session id.

---

### User Story 4 - Rehearse a story (Priority: P1)

From a story, the person presses Rehearse this story. A one-question practice session starts in the
usual live screen: the interviewer asks a question from the bank that fits the story's competency
and asks the person to tell the story in under two minutes. The person answers by typing or by voice.
When it ends, the usual grading runs with the story in context, and the report adds a rehearsal
panel: which STAR parts and metrics of the story were landed or missed, the length against two
minutes, delivery for a voice answer, and the score, with an offer to set the story's strength from
the score. The story's last rehearsed date is updated.

**Why this priority**: Telling a story out loud is what makes it usable under pressure; the wireframe
names rehearsal as the story bank's primary action.

**Independent Test**: With the fake AI, rehearse a story, answer, end, see the report's rehearsal
panel with key points hit and missed, set the strength, and see last rehearsed and strength updated
on the story.

**Acceptance Scenarios**:

1. **Given** a story tagged Performance, **When** the person presses Rehearse this story, **Then** a
   one-question session starts whose question is a people-management › Performance question (never
   practiced first), the session records the story, and the interviewer is told it is a story
   rehearsal.
2. **Given** a story whose competencies have no question in the bank (a company value only), **When**
   rehearsed, **Then** a behavioral question is used instead, and the person is told which.
3. **Given** the rehearsal session ends with an answer, **Then** the story's `last_rehearsed` is that
   day, without any AI call.
4. **Given** the report is graded, **Then** the rehearsal panel lists each key point (each filled STAR
   part and each metric) as landed or missed with a short note, the answer's length in words (and
   minutes for voice) against two minutes, and the delivery card for voice answers.
5. **Given** the rehearsal panel, **When** the person presses "Set strength to N" (N = the rounded
   score), **Then** the story's strength becomes N; nothing changes the strength without that press.
6. **Given** the rehearsal session ends without any answer, **Then** last rehearsed is unchanged.

---

### User Story 5 - Story candidates from the inbox (Priority: P2)

When the inbox reads a personal document such as a performance review or a résumé, extraction can
propose story candidates: a title, the STAR parts it can support, competencies and the exact quote
it came from. Apply creates a draft story file; Undo in the change log removes it again, unless the
person has edited it since.

**Why this priority**: Reviews and résumés hold the raw material for stories; this turns them into
drafts without retyping, while keeping the person in charge.

**Independent Test**: With the fake AI, extract an inbox item into a story candidate, Apply, see the
draft in the Story bank, Undo, and see it gone and the suggestion pending again.

**Acceptance Scenarios**:

1. **Given** an inbox item whose extraction returns a story candidate with a quote found in the text,
   **When** the item shows, **Then** the candidate is listed with its title, competencies and quote,
   and Apply and Dismiss.
2. **Given** a pending story candidate, **When** the person presses Apply, **Then** a story file with
   `draft: true` and `source: inbox` is written, a line is added to the inbox change log, and the
   Story bank lists it marked Draft.
3. **Given** an applied candidate, **When** the person presses Undo, **Then** the draft file is
   removed, the undo is logged, and the suggestion is pending again.
4. **Given** the person edited the draft since Apply, **When** Undo is pressed, **Then** it is refused
   with "This story has changed since; delete it from the Story bank instead."
5. **Given** a draft opened in the editor, **When** the person saves it, **Then** it is no longer a draft.

---

### User Story 6 - Stories everywhere they help (Priority: P2)

The question detail page shows the stories that fit the question, ranked by fit. The coach chat's
Story bank context toggle works. Plan items of kind story lead to the story bank or straight to a
rehearsal. The coach's pick can suggest rehearsing a stale story or writing one for a coverage gap.

**Why this priority**: These are small links that make the bank part of daily practice, each
building on stories that already exist.

**Independent Test**: Each integration can be checked alone: a question with a matching story lists
it; the coach context summary counts stories; a story plan item has a story bank link; with a gap
and no plan items the pick suggests the gap with its score parts.

**Acceptance Scenarios**:

1. **Given** a question in Performance and a strong story tagged Performance, **When** the question
   detail opens, **Then** "Stories that fit" lists the story as "strong fit" before partial ones,
   each linking to the story; without matches it says none fit and links to New story.
2. **Given** the coach page, **When** the Story bank toggle is on, **Then** the context summary counts
   the stories sent and "See exactly what is sent" shows them; when off, no story is sent.
3. **Given** a plan item of kind story, **When** the plan shows it, **Then** it links to the Story bank,
   or to that story's rehearsal when the item names a story.
4. **Given** stories not rehearsed in 14 days or a competency with no story, **When** the coach's pick
   is computed, **Then** a story candidate can appear with its score parts, and its Start opens the
   story to rehearse, or a new story for that competency.

---

### Edge Cases

- No library folder: the Story bank says to choose one in Settings; saving is refused.
- Two stories with the same title: the second gets a numbered file name (`-2`).
- A story file without front matter or with an unknown competency: an unknown competency is kept and
  shown on the story but has no matrix column; a file without a title is reported with its field.
- A story's role is deleted or archived: the role is shown by its slug and the story still loads.
- A rehearsal of a story deleted while the session runs: the session and report still work; the
  rehearsal panel says the story is gone and no strength is offered; last rehearsed is skipped.
- A rehearsal report graded without key points from the AI: points it did not judge show as "not
  judged" rather than missed.
- Save as story from a report question whose question no longer exists: the competency is left empty.
- Inbox Undo after the draft was deleted by hand: the undo is logged and the suggestion becomes pending.
- A story with no competency: it is listed but appears in the matrix with no cells; the hint suggests
  adding one.
- Very long STAR parts: each part is limited to 4,000 characters, with a field error past that.

## Requirements *(mandatory)*

### Functional Requirements

**Story files**

- **FR-001**: Each story MUST be one file `stories/<slug>.md` in the library folder, with YAML front
  matter holding: `title` (required), `competencies` (list of ids), `tracks` (em, ic), `roles` (role
  slugs), `metrics` (short texts), `last_rehearsed` (date), `strength` (1-5), `source` (manual,
  feedback, inbox, coach), `source_ref` (session or inbox item), `draft` (true or absent), `created` and
  `updated`; and a Markdown body with `## Situation`, `## Task`, `## Action` and `## Result` sections.
- **FR-002**: Story files MUST be validated when read; an invalid file MUST be reported with its file
  and field and left out of the bank, without blocking the other stories.
- **FR-003**: The bank MUST be rebuilt from the files on each read, re-reading only changed files, so
  hand edits, added and removed files show on the next request.
- **FR-004**: Saving a story MUST write the file atomically and refuse a library inside the built-in
  content; the file name MUST come from the title, numbered on a collision, and stay the same when
  the title changes later.
- **FR-005**: The app MUST ship no seed stories.

**Story bank screen**

- **FR-006**: The Story bank MUST show the number of stories, New story as the primary action, a
  search box and filters for competency, track and role, which filter both the list and the matrix.
- **FR-007**: The story list MUST show each story's title, competencies, last rehearsed (or "never"),
  strength, and a Draft mark, each linking to its editor.
- **FR-008**: The editor MUST offer title, Situation, Task, Action, Result, competencies (grouped by
  category, plus company values of active roles), tracks, roles, metrics (one per line) and strength,
  with Save, Delete (confirmed) and Rehearse this story.
- **FR-009**: The editor MUST show a live hint: words against about 300 (two minutes spoken), the
  empty STAR parts, and a warning when neither the result nor the metrics contain a number.

**Coverage matrix**

- **FR-010**: Matrix columns MUST be the behavioral and people-management subcategories of the
  taxonomy in taxonomy order, then the accepted values of active roles (one column per distinct value
  name, labeled with the company); rows are the filtered stories.
- **FR-011**: A cell MUST be strong when the story is tagged with the competency and is complete (all
  four parts filled), quantified (a metric or a digit in the result), not a draft, and its strength is
  unset or at least 3; partial when tagged but not all of that; empty otherwise.
- **FR-012**: Each column MUST show its count of tagged stories; competencies with no story MUST be
  listed as gaps ("No story for Conflict") and those with only partial cells as weak, with a link to
  the coach for prompts.
- **FR-013**: The matrix MUST be computed without AI and give the same result for the same files.

**Candidates**

- **FR-014**: Each per-question review on the feedback report MUST offer Save as story, opening the
  editor prefilled from that question's stronger outline (labels matched to STAR parts; unmatched
  points appended to Action with their labels; no outline: the person's answer goes to Situation),
  the question's subcategory as competency, the session level's track, and the session's role.
- **FR-015**: Inbox extraction MUST be able to return story-candidate suggestions (title, situation,
  task, action, result, competencies from the given list, the exact quote), checked like other
  suggestions (quote found, else dropped and counted).
- **FR-016**: Applying a story candidate MUST write a draft story (`draft: true`, `source: inbox`,
  `source_ref` the item) and log the change; Undo MUST remove the file only while it is unchanged
  since Apply, else refuse, and log the undo.
- **FR-017**: Saving a draft from the editor MUST clear its draft mark.

**Rehearsal**

- **FR-018**: Rehearse this story MUST start a one-question practice session through the existing
  practice sessions, with the story recorded in the session, the question chosen without AI: a
  question whose subcategory is one of the story's competencies (first listed first, never practiced
  first, then by id), else the first behavioral question; the type, level and persona follow from the
  question's category and the story's track.
- **FR-019**: The interviewer MUST be told that this is a story rehearsal and to ask the person to tell
  it in under two minutes, with at most one follow-up.
- **FR-020**: Grading a rehearsal MUST use the existing grader with the story's parts and metrics as
  numbered key points and MUST return, for each key point, landed or missed with a short note; points
  the answer leaves out MUST be shown as "not judged".
- **FR-021**: The feedback report of a rehearsal MUST show a rehearsal panel: key points landed and
  missed, the answer's words (and spoken minutes for voice) against two minutes, the delivery card
  for voice answers, the score, a link back to the story, and "Set strength to N".
- **FR-022**: When a rehearsal session ends with at least one answer, the story's `last_rehearsed` MUST
  be set to that day; a failure to write it MUST NOT fail the session.
- **FR-023**: The story's strength MUST change only when the person presses Set strength or edits it.

**Integrations**

- **FR-024**: The question detail MUST list the stories that fit: tagged with the question's
  subcategory, or sharing a tag; strong before partial, then by most recently rehearsed.
- **FR-025**: The coach chat MUST offer a working Story bank toggle (on by default in ask and check-in,
  off in debrief and prep) that sends each story's title, competencies, parts (trimmed), metrics and
  last rehearsed within its own budget.
- **FR-026**: Plan items of kind story MUST link to the Story bank, or to the named story's page with
  rehearsal when the item names a story.
- **FR-027**: The coach's pick MUST add story candidates computed in code: the most stale story (never
  rehearsed or not for 14+ days) and the first coverage gap, scored with 013's named parts and a
  documented base, Start opening the story or a new story for that competency.
- **FR-028**: Every screen part MUST be keyboard and screen-reader accessible and usable at 360 px; the
  matrix scrolls sideways within its card and marks cells in words for screen readers.

### Key Entities

- **Story**: one STAR story file: title, four parts, competencies, tracks, roles, metrics, last
  rehearsed, strength, source and its reference, draft mark, created and updated times.
- **Competency**: a column of the matrix: a behavioral or people-management subcategory, or an accepted
  company value of an active role.
- **Coverage**: per competency, the stories tagged with it, each a strong or partial fit; the
  competency's state is covered, weak or gap.
- **Story candidate**: an inbox suggestion that becomes a draft story on Apply.
- **Rehearsal**: a one-question practice session linked to a story, graded with key points.
- **Key point**: one STAR part or metric of a story, judged landed or missed in a rehearsal.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person can go from a graded mock answer to a saved story in under one minute and
  three presses (Save as story, edit, Save).
- **SC-002**: The coverage matrix gives the same cells, counts, gaps and weak competencies on every load
  of the same files, and reflects a saved story on the next view.
- **SC-003**: A rehearsal takes one press from a story to the interviewer's question, and its report
  shows every key point as landed, missed or not judged.
- **SC-004**: Nothing proposed by the AI (an inbox candidate, a strength from a score) is written to a
  story without the person's press, and every inbox Apply can be undone from the change log.
- **SC-005**: Hand edits to a story file appear on the next screen load in 100% of cases, and an invalid
  file is reported with its file and field.
- **SC-006**: The full test suite stays green and under five minutes.

## Assumptions

- Stories live only in the library folder; there is no built-in `stories/` content (FR-005).
- STAR parts are stored as headed body sections, not front matter fields, so the file reads naturally;
  the app parses the four headings back.
- Competency ids are taxonomy subcategory ids; a company value is tagged by the slug of its name.
- A spoken two-minute story is about 300 words (150 words a minute).
- The rehearsal reuses the practice persona list: the hiring manager persona when it exists, else the
  first interviewer persona.
- "Stale" means never rehearsed or last rehearsed 14 or more days ago, matching 013's 14-day horizon.
- Story prefill from feedback uses the report already graded; no new AI call is made.
- Inbox story candidates stay local like every inbox item; they are never sent to research.
