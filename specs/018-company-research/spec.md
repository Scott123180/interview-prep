# Feature Specification: Company research

**Feature Branch**: `018-company-research`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature 018-company-research (roadmap M6, first feature): research
agents (the Claude CLI with web search and fetch only), cited and dated briefs per role, company
values added to grading, an interviewer persona from research, reported questions collected into a
role collection marked unverified. Screen: role detail, Research tab (wireframe `role`, notes 5, 6
and 7). The run starts only when the person presses Research this company or Refresh; only the
company name, role title, level and public job description are sent; the structured answer is
validated; prompts live in prompts/research/; long timeout with progress; typed failures and no
fallback. The brief is saved as roles/<slug>/research/<date>-brief.md with front matter (sources,
generated_at, model) and readable sections, validated at load; findings without a usable source
are dropped; staleness is shown. Accept or dismiss each suggestion: values go to grading (role.yaml
`values:` plus a company values rubric dimension through a prompt variable), a persona becomes a
library persona file offered when practicing for that role, reported questions go through the
import duplicate check and review into a hand-made collection 'Reported: <Company>' as unverified
questions with their source URL, level and process hints are shown next to the Level and Rounds
cards and never applied automatically. Timeline events for researched, accepted and dismissed."

## Clarifications

### Session 2026-12-22

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`
(D-281 to D-286).

- Q: Does one research run make a single call that covers every section, or one call per
  section ("5 agents" in the wireframe)? → A: One call per run covering all five sections and the
  suggestions; the wireframe's five agents become five sections of one brief. One call keeps the
  cost of a run predictable and the sources shared across sections.
- Q: Does research refresh automatically before each interview date, or only on request
  (wireframe open question 10)? → A: Only on request. The tab shows staleness (older than 30 days
  is marked) so the person knows when to press Refresh; nothing spends on its own.
- Q: Can a level or process hint be accepted and applied to the role? → A: No. Hints are shown with
  their sources next to the Level and Rounds cards and on the Research tab, with Dismiss only; the
  person applies them by hand with the existing Change and Edit controls.
- Q: Which graded sessions get the company values dimension? → A: Behavioral and
  people-management sessions practiced for a role with accepted values (the wireframe's
  "behavioral rounds"); open-ended, system design and coding grading is unchanged.
- Q: Is the wireframe's "Ask a follow-up" button part of this feature? → A: No. It is left out of
  v1 (Refresh is the only way to run again); the summary row keeps Refresh as its one action.

## User Scenarios & Testing *(mandatory)*

A person preparing for a specific company wants to walk in knowing what the company builds, how
its engineers work, what it values and what candidates report being asked. Today the role page's
Research tab says "Coming in M6". This feature lets the person ask the research agent to look the
company up on the web, read a brief in which every finding names its sources and the date they were
read, and choose which findings should change their practice: the company's values join the
grading of this role's mocks, an interviewer persona drawn from the research joins this role's
practice, and the questions candidates report join the question bank, clearly marked unverified.
Nothing the research suggests changes the app until the person accepts it.

### User Story 1 - Research a company and read a cited brief (Priority: P1)

On a role's Research tab the person presses "Research this company". The tab says what will be
sent (the company name, the role title and level, and the job description text, nothing personal),
which provider and model will run, and that it takes a few minutes. While it runs the tab shows
that research is in progress with the elapsed time. When it ends, the tab shows the brief: a
summary row (number of sections and sources, when it was researched, Refresh) and one card per
section (products and strategy, engineering culture and stack, values and leadership, interview
reports, recent news) whose findings each cite one or more sources. Each citation opens the source
page in the person's browser. The brief is saved as a readable file in the role's folder and a
"Researched" line appears on the timeline.

**Why this priority**: the brief is the base everything else in this feature builds on, and it is
what the wireframe's Research tab shows.

**Independent Test**: with the fake provider returning a recorded research answer, press Research
this company on a role with no brief; the five section cards appear with findings and numbered
citations whose links point to the recorded URLs and open in a new tab; the brief file exists in
`roles/<slug>/research/`; the timeline shows "Researched".

**Acceptance Scenarios**:

1. **Given** a role without research, **When** the person opens the Research tab, **Then** it
   explains what research does, lists exactly what will be sent, names the research job's
   provider, model and effort, and offers one primary action "Research this company".
2. **Given** the person presses "Research this company", **Then** the tab shows "Researching
   <company>…" with the elapsed time and a note that it usually takes a few minutes, and the button
   cannot be pressed again until the run ends.
3. **Given** the run succeeds, **Then** the brief is shown with its section cards, each finding
   with its numbered citations, the count of sources, the date researched and the provider, model
   and effort that produced it.
4. **Given** a brief is shown, **When** the person activates a citation, **Then** the source opens
   in a new browser tab (never inside the app).
5. **Given** the run fails (the CLI is missing or signed out, the run times out, or the answer does
   not fit the expected shape), **Then** the tab shows the plain reason with "Try again", nothing is
   saved, any earlier brief stays as it was, and no other provider or model is tried.
6. **Given** the person leaves the role page while research runs, **When** they come back, **Then**
   the tab still shows the run in progress (or its result once finished).

---

### User Story 2 - See how fresh the research is and refresh it (Priority: P1)

The summary row says how long ago the brief was researched ("Researched 34 days ago"). A brief
older than 30 days is marked stale next to Refresh. Refresh runs a new research and the new brief
replaces the shown one; earlier briefs stay in the folder.

**Why this priority**: company facts age quickly, and an undated brief would mislead.

**Independent Test**: with a fixture brief dated 34 days before the test clock, the summary reads
"Researched 34 days ago" with a stale mark and a Refresh button; pressing Refresh shows the new
brief dated today.

**Acceptance Scenarios**:

1. **Given** a brief researched today, **Then** the row reads "Researched today".
2. **Given** a brief researched more than 30 days ago, **Then** the row reads "Researched N days
   ago" and shows a stale mark beside Refresh.
3. **Given** the person presses Refresh and the run succeeds, **Then** the new brief is shown, the
   earlier brief file is kept (a run on the same day replaces that day's file), and suggestions of
   the new brief start undecided.
4. **Given** research never runs on its own, **When** a role's interview date approaches, **Then**
   no research is started without the person pressing a button.

---

### User Story 3 - Add the company's values to grading (Priority: P1)

The values and leadership card lists the company's stated values with their sources and offers
"Add to grading" and "Dismiss". Accepting stores the values in the role (with their sources). From
then on, every graded behavioral or people-management mock for this role is graded with an extra
"Company values" dimension, and its report names the values used.

**Why this priority**: the wireframe makes values the main way research changes practice ("added
to behavioral grading for this role").

**Independent Test**: accept the values of a fixture brief; `role.yaml` holds them; grade a
behavioral session for that role with the fake grader; the grader's request contains the values,
the report has a "Company values" dimension with a score, and the report says which values were
used.

**Acceptance Scenarios**:

1. **Given** a brief with a values suggestion, **When** the person presses "Add to grading",
   **Then** the values (name, short description, sources) are saved on the role, the card says
   "Added to behavioral grading for this role", and the timeline records the acceptance.
2. **Given** the person presses "Dismiss", **Then** nothing changes on the role, the card shows
   "Dismissed" with "Undo dismiss", and the timeline records the dismissal.
3. **Given** a role with accepted values, **When** a behavioral or people-management session for
   that role is graded, **Then** the rubric used gains one "Company values" dimension describing
   those values, the grader is asked to score it, and the report lists the values used.
4. **Given** a role with accepted values, **When** a general session (no role) or a session of
   another type is graded, **Then** grading is unchanged.
5. **Given** values were accepted, **When** the person wants them gone, **Then** "Remove from
   grading" on the values card clears them from the role and the timeline records it; reports
   already graded keep the values they were graded with.

---

### User Story 4 - Practice with an interviewer persona built from research (Priority: P2)

The interview reports card may suggest an interviewer persona drawn from what candidates report
(for example, a calm interviewer who digs into safety trade-offs). Accepting it writes a persona
file to the library, marked as coming from research with its sources, and the persona is offered
in Practice when practicing for this role.

**Why this priority**: it makes "Practice as <company>" (wireframe note 7) feel like the company,
but practice works without it.

**Independent Test**: accept a fixture brief's persona; a persona file exists in the library's
`personas/` folder with `source: research`, the role and the source URLs; Practice for the role
lists it as an interviewer; general Practice does not.

**Acceptance Scenarios**:

1. **Given** a persona suggestion, **When** the person presses "Add persona", **Then** a persona
   file named after the role and the persona is written to the library, the card shows "Added to
   practice for this role", and the timeline records the acceptance.
2. **Given** an accepted persona, **When** the person sets up practice for that role, **Then** the
   persona is in the interviewer list, labeled as from research.
3. **Given** an accepted persona, **When** the person sets up general practice or practice for
   another role, **Then** that persona is not listed.
4. **Given** a persona file with the same name already exists in the library, **Then** accepting
   does not overwrite it: the new file gets a numbered name.

---

### User Story 5 - Collect reported questions as unverified questions (Priority: P2)

The interview reports card lists questions candidates report being asked, each with its source.
"Review questions" opens the same review step as question import: duplicates of questions already
in the bank are marked and unchecked, the category is guessed, and the person picks which to keep.
Confirming writes the questions to the library, marked as from research and unverified with their
source address, into the hand-made collection "Reported: <Company>". The question bank shows an
"Unverified" badge on each of them.

**Why this priority**: reported questions are valuable practice material, but they are hearsay
and must look different from vetted questions.

**Independent Test**: open the review for a fixture brief's questions; a duplicate of an existing
bank question is marked; confirm the rest; the collection "Reported: Northwind Robotics" exists
with those questions; each shows "Unverified" in the question bank and its detail shows the source
link.

**Acceptance Scenarios**:

1. **Given** reported questions in the brief, **When** the person presses "Review questions",
   **Then** the import review opens with one row per question, duplicates marked and unchecked,
   and the source named as the company's research.
2. **Given** the person confirms the review, **Then** each checked question is saved with source
   "research", marked unverified, with its source address; the collection "Reported: <Company>"
   holds them; the suggestion shows "Added to Reported: <Company>" with a link; the timeline
   records the acceptance.
3. **Given** "Reported: <Company>" already exists (from an earlier brief), **When** more questions
   are confirmed, **Then** they are added to the same collection, not a second one.
4. **Given** the question bank, **Then** every unverified question shows an "Unverified" badge in
   the list and on its detail page, with the source link on the detail page.
5. **Given** the person dismisses the questions suggestion, **Then** nothing is written and the
   timeline records the dismissal.

---

### User Story 6 - See level and process hints where they matter (Priority: P3)

Research may find hints about the company's levels ("M2 manages two to three teams") or its
interview process ("candidates report a working-session design round"). These are shown on the
Research tab and on the Overview tab next to the Level card and the Rounds card, each with its
source, and are never applied automatically. The person can dismiss them.

**Why this priority**: helpful context, but the person already sets level and rounds by hand.

**Independent Test**: with a fixture brief holding a level hint and a process hint, the Overview
tab shows "From research" under the Level card and under the Rounds card with the source links;
Dismiss hides each; the role's level and rounds are unchanged.

**Acceptance Scenarios**:

1. **Given** a brief with a level hint, **Then** the Level card shows it as "From research" with
   its source, and the confirmed level is unchanged.
2. **Given** a brief with a process hint, **Then** the Rounds card shows it as "From research" with
   its source, and the rounds are unchanged.
3. **Given** the person dismisses a hint, **Then** it is no longer shown on Overview and the
   timeline records the dismissal.

---

### Edge Cases

- A finding has no source, or only a malformed or non-web address: it is left out of the brief,
  and the brief says how many findings were left out for lacking a source.
- A suggestion (values, persona, question, hint) has no usable source: it is left out like a
  finding.
- A whole section ends up with no findings: the card says "Nothing found with a source".
- Every finding lacks a source: the run counts as failed (unusable answer) and nothing is saved.
- The brief file is edited by hand and no longer valid: the tab names the file and the field and
  offers Refresh; grading and practice keep using what was already accepted on the role.
- Research is pressed on an archived or closed role: allowed (research is read-only toward the
  company), but the role must exist.
- The role has no job description: research runs with the company, title and level only.
- The research job is set to a provider without web access: research is refused with the plain
  reason (research needs Claude in v1), with no fallback.
- Two presses or two browser tabs: only one run per role at a time; a second press joins the
  running one.
- The role's company is renamed after research: the brief keeps the company it was researched for
  and the tab says so; Refresh researches the new name.
- A reported question's review is confirmed with nothing checked: nothing is written and the
  suggestion stays undecided.
- A library is read-only or missing: research and every accept are refused with the plain reason.

## Requirements *(mandatory)*

### Functional Requirements

**Research run**

- **FR-001**: A research run MUST start only when the person presses "Research this company" or
  "Refresh" on a role's Research tab. Nothing may start research automatically.
- **FR-002**: A run MUST send only the role's company name, title, track, company level name, app
  level (when set) and job description text. It MUST NOT send audio, documents, notes, contacts,
  timeline, sessions, stories or any other personal data.
- **FR-003**: A run MUST go through the research job of the AI provider layer, which allows web
  search and web fetch and no other tool, with the provider, model and effort set for that job.
- **FR-004**: The run's answer MUST be validated against a schema; an answer that does not fit, or
  whose findings all lack a usable source, MUST fail as an unusable answer.
- **FR-005**: The run MUST have a time limit of 15 minutes; while it runs the tab MUST show that it
  is in progress with the elapsed time; at most one run per role may be in progress, and a second
  request joins the first.
- **FR-006**: A failed run MUST show the plain reason with "Try again", save nothing, keep the
  earlier brief, and MUST NOT try another provider or model.
- **FR-007**: The research prompts MUST be files in `prompts/research/`.

**The brief**

- **FR-008**: Each finding MUST carry at least one source; each source MUST have a web address
  (http or https), a title and the date it was read. Findings and suggestions without a usable
  source MUST be left out and their number recorded and shown.
- **FR-009**: A brief MUST record when it was generated and the provider, model and effort used,
  the company and title researched, and its sources list.
- **FR-010**: A brief MUST be saved in the role's folder as `research/<YYYY-MM-DD>-brief.md`
  (the local date of the run), with the data in front matter and the findings as readable Markdown
  sections with numbered citations and a sources list. A second run on the same day replaces that
  day's file; earlier briefs are kept.
- **FR-011**: The newest valid brief MUST be shown. A brief that fails validation MUST be reported
  with the file and the field, and the tab offers Refresh.
- **FR-012**: The summary row MUST show the number of sections and sources, how long ago the brief
  was researched in days, the producing model, and a stale mark when it is older than 30 days.

**Research tab**

- **FR-013**: The tab MUST show one card per section (products and strategy, engineering culture
  and stack, values and leadership, interview reports, recent news), each finding with numbered
  citations that open the source in a new browser tab, and the count of sources in the card.
- **FR-014**: The tab MUST state what was sent and where the brief is saved.
- **FR-015**: Each suggestion that affects the app (values, persona, reported questions, level hint,
  process hint) MUST show its sources and its state (undecided, accepted, dismissed), and MUST
  change nothing until the person accepts it. Dismissed suggestions MUST offer "Undo dismiss".

**Values in grading**

- **FR-016**: Accepting the values MUST store them on the role (each value's name, short
  description and source addresses), replacing earlier accepted values; when they were accepted
  is recorded on the timeline. "Remove from grading" MUST clear them.
- **FR-017**: Grading a behavioral or people-management session that was practiced for a role with
  accepted values MUST add one "Company values" dimension (naming the company and describing each
  value) to the chosen rubric and pass the values to the grader through the grading prompt file.
  The report MUST store and show the values used.
- **FR-018**: Grading of other sessions MUST be unchanged.

**Persona from research**

- **FR-019**: Accepting a persona MUST write a persona file to the library's `personas/` folder,
  named `<role-slug>-<persona-name-slug>.md` (numbered when taken), in the existing persona format,
  marked as from research, naming the role and listing its source addresses.
- **FR-020**: A persona that names a role MUST be offered in Practice only when practicing for that
  role, labeled as from research.

**Reported questions**

- **FR-021**: "Review questions" MUST open the existing import review with the reported questions,
  using its duplicate detection and category guess.
- **FR-022**: Confirming MUST write each checked question with source "research", marked
  unverified, with its source address, and add them to the hand-made collection "Reported:
  <Company>" (created if missing, extended if present).
- **FR-023**: The question bank MUST show an "Unverified" badge on unverified questions, in the
  list and the detail page, and the detail page MUST link the source address.

**Hints**

- **FR-024**: Level and process hints MUST be shown on the Research tab and next to the Level and
  Rounds cards on Overview, each with its sources, MUST NOT change the level or rounds, and MUST
  offer Dismiss.

**Timeline**

- **FR-025**: The timeline MUST record "Researched" (with the number of sources) for each saved
  brief, and an entry for each suggestion accepted, dismissed, restored or removed.

**Checks**

- **FR-026**: An opt-in live check MUST research a company named on the command line with the real
  research job; it MUST NOT be part of the full test suite.

### Key Entities

- **Research brief**: one run's result for a role: company and title researched, generated time,
  provider/model/effort, sources (address, title, date read), sections of findings (text plus
  source references), suggestions with their states, and the number of findings left out.
- **Source**: a web page cited by findings: address, title, date read; numbered within a brief.
- **Suggestion**: a finding that can change the app: values (a list), an interviewer persona, a
  list of reported questions, a level hint, a process hint; each with sources and a state.
- **Company values (on the role)**: accepted values with descriptions and sources, used in grading.
- **Research persona**: a library persona file marked as from research, tied to one role.
- **Unverified question**: a library question with source "research", unverified, and its source
  address, in the collection "Reported: <Company>".

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From the Research tab, a person gets a saved, cited brief with one press and no
  other input.
- **SC-002**: 100% of findings and suggestions shown carry at least one source with a web address
  and a date read.
- **SC-003**: Research never starts without a press: zero runs are started by opening pages,
  dates passing or app start.
- **SC-004**: What leaves the machine for research is limited to the five role fields named in
  FR-002, verified by a test of the request text.
- **SC-005**: After accepting values, 100% of behavioral and people-management reports for that
  role show the values used and a company values score; reports for other sessions are unchanged.
- **SC-006**: Every reported question in the bank is visibly marked unverified and links its
  source.
- **SC-007**: The full test suite stays under 5 minutes with no real AI or network calls.

## Assumptions

- One research call per run produces the whole brief (all sections and suggestions); the
  wireframe's "5 agents" is represented as five sections of one run. This keeps one run's cost
  to one call.
- "Ask a follow-up" from the wireframe is not part of this feature; Refresh is the only way to run
  research again.
- Values apply to behavioral and people-management grading (the wireframe's "behavioral rounds");
  system design, coding and open-ended grading is unchanged.
- The research answer may name a category for each reported question; the import review's guess is
  used when it does not.
- Research runs in the existing server process like grading; a run survives leaving the page but
  not an app restart.
- The level and process hints are informational only; the person changes level and rounds by hand
  with the existing controls.
