# Feature Specification: Question bank expansion (research-backed)

**Feature Branch**: `032-question-bank-expansion`

**Created**: 2026-12-31

**Status**: Draft

**Input**: Roadmap feature 032 (M10 Content and coding): "Research-backed growth of the built-in bank: questions interviewers like to ask, from engineering and hiring blogs and hiring and management books, each with why it is asked and what a strong answer shows, cited, written in our own words (no copied text), across every category and level, deduplicated against the bank". Screens: `question-bank`, `question`. Your input D-423 (M9):

> "I want a concerted effort to improve the question bank collection. there must be tons of blogs on the internet and references from hiring and management books with questions that people like to ask and why. that would be a great benefit to the program if you could beef up that the same with the coding problems."

Coding problems are feature 034; this feature covers behavioral, people-management, open-ended and system-design questions only.

## Clarifications

### Session 2026-12-31

- Q: Which new subcategories should the taxonomy gain? → A: Eleven, where the research shows gaps: behavioral `growth-feedback` (Growth & feedback) and `delivery-pressure` (Delivery & pressure); people-management `team-health` (Team health) and `execution-planning` (Execution); system-design `feeds-social` (Feeds & social), `transactions` (Payments & transactions), `media-files` (Media & files) and `reliability-ops` (Reliability & operations); open-ended `strengths` (Strengths & growth areas), `working-style` (Working style) and `offer-logistics` (Offer & logistics). Influence without authority, customer focus and managing managers go into existing subcategories with tags, so the story bank's competency matrix grows by four columns, not seven.
- Q: What is the key for a question's cited sources called? → A: `references`, because `source` already means where the file came from (built-in, mine, imported, ai, research); `sources` next to `source` would be easy to confuse.
- Q: What does the detail page show for a question without why, pitfalls or references? → A: Nothing for those sections: they appear only when present, so user-written and older questions look as they do today (signals and follow-ups keep their "None yet" hints).
- Q: Do the 33 existing non-coding built-in questions also get why, pitfalls and references? → A: Yes, so every built-in non-coding question meets FR-003; their text, ids, signals and follow-ups stay as they are. Coding questions are left for 034.
- Q: How is the plan's capped question catalog balanced across categories? → A: Round-robin by category in taxonomy order, each category keeping its bank order, until the cap (150) is reached; with fewer questions than the cap nothing changes.

## Background

- The built-in bank (`content/questions/`) has 41 questions: 9 behavioral, 9 people-management, 5 open-ended, 10 system-design and 8 coding, in category/subcategory folders (002). Each question file has text, tracks, levels, difficulty, tags, signals (what a strong answer shows) and follow-ups.
- Wireframe `question` notes: (1) metadata and file path from front matter; (2) signals, what a good answer shows, used by the grader; (3) follow-ups the interviewer may ask; (4) matching stories; (5) attempts.
- Wireframe `question-bank` notes: categories with question counts and subcategory chips; the taxonomy is a data file; one Markdown file per question in a folder per category/subcategory; search covers everything.
- The coach's pick (025), the plan (012), loops (023), role tailoring (011), story rehearsal (019) and practice selection (005) all pick from the bank, and E2E runs against the built-in bank plus a fixture library.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Practice from a much larger, realistic bank (Priority: P1)

An engineering manager or senior engineer opens the Question bank and finds hundreds of realistic questions in every non-coding category, spread across subcategories, both tracks and every level, so practice sessions, loops and the coach's suggestions keep finding fresh, relevant questions instead of cycling through a handful.

**Why this priority**: the bank is what every practice session draws from; 33 non-coding questions run out after a few weeks of practice.

**Independent Test**: open the Question bank; each of the four non-coding categories shows at least 50 questions; filter by each track and each level and see questions for every interview type.

**Acceptance Scenarios**:

1. **Given** the built-in bank, **When** the Question bank opens, **Then** behavioral, people-management, open-ended and system-design each show at least 50 questions, and every subcategory has at least 4.
2. **Given** a track and a level from the scale (for example EM / Director or IC / Principal), **When** the bank is filtered by them, **Then** every non-coding category still has questions.
3. **Given** a practice session by category, a full loop, or the coach's pick, **When** it chooses questions, **Then** it works as before and draws from the larger bank.

### User Story 2 - Understand why a question is asked and what good looks like (Priority: P1)

Before practicing, the user opens a question and reads why interviewers ask it, what a strong answer shows, the common pitfalls, likely follow-ups, and where the question comes from (the books and articles that recommend it), so they prepare for the intent and not just the words.

**Why this priority**: D-423 asks for "questions that people like to ask and why"; knowing the intent is what makes the practice transfer to a real interview.

**Independent Test**: open any new built-in question; the detail page shows "Why interviewers ask this", "What interviewers look for", "Common pitfalls", "Likely follow-ups" and "References" with titles, authors or publishers, links where there are any, and the date the web source was read.

**Acceptance Scenarios**:

1. **Given** a built-in non-coding question, **When** its detail page opens, **Then** it shows why the question is asked, at least three signals, the pitfalls, at least two follow-ups and at least one reference.
2. **Given** a reference with a web address, **When** it is shown, **Then** it is a link that opens in a new tab and shows when it was read.
3. **Given** a question without these new fields (an older or user-written file), **When** its detail page opens, **Then** the page looks as it does today: no empty "why", pitfalls or references sections.
4. **Given** the coach's prep conversation about a question, **When** the coach is asked for help, **Then** it knows why the question is asked and its pitfalls.

### User Story 3 - Files stay plain, valid and editable (Priority: P2)

A user who keeps their library in git, or edits question files by hand, sees the new fields as plain YAML keys, gets errors that name the file and field when they make a mistake, and keeps every new field when they edit a built-in question in the app (which saves their own copy).

**Why this priority**: constitution IV; the expansion must not make the files harder to read or break existing libraries.

**Independent Test**: break a reference in a library question file (a bad web address); the content issues name that file and `references.0.url`. Edit a new built-in question in the app; the saved copy still has its why, pitfalls and references.

**Acceptance Scenarios**:

1. **Given** existing question files without the new keys, **When** the library loads, **Then** they load with zero issues.
2. **Given** a question file with a malformed new field, **When** the library loads, **Then** the issue names the file and the field path.
3. **Given** a built-in question with why, pitfalls and references, **When** it is edited and saved from the app, **Then** the user's copy keeps them unchanged.

### Edge Cases

- A reference with only a title (a book cited by title and author) is valid; a reference with a web address that is not http or https is an error.
- A reference's read date must be a calendar date (YYYY-MM-DD).
- The plan's question catalog is capped for the AI prompt; with a bank several times larger the cap must still include questions of every category instead of only the first categories in order.
- The story bank's competency columns are the behavioral and people-management subcategories; new subcategories add columns there.
- A question imported from a file keeps the fields the importer read before; new keys in an imported file are not carried over (unchanged import behavior).
- New built-in question text must not duplicate (after normalization) any existing built-in question or the E2E import fixtures, or the import's duplicate detection changes.

## Requirements *(mandatory)*

### Functional Requirements

**Content**

- **FR-001**: The built-in bank MUST gain at least 250 new non-coding questions, with at least 50 questions in each of behavioral, people-management, open-ended and system-design after the expansion.
- **FR-002**: Every subcategory of those four categories MUST have at least 4 questions; new questions MUST cover both tracks (EM and IC) and every level of each track's scale in every non-coding category, and use all three difficulties.
- **FR-003**: Every built-in non-coding question (new and existing) MUST have why interviewers ask it (one short paragraph), at least three signals of a strong answer, at least two common pitfalls, at least two follow-ups and at least one reference.
- **FR-004**: Every reference MUST name a real, identifiable source: a book by title and author (with publisher and year where known), or a web article by title with author or publisher, its address and the date it was read. Sources MUST NOT be invented, and no source text may be quoted or copied; questions, rationales and guidance are written in the app's own words and house style.
- **FR-005**: The taxonomy MUST gain subcategories only where the research shows a real gap that existing subcategories do not cover, each with import keywords; existing subcategory ids MUST stay unchanged. The new subcategories are the eleven listed in Clarifications.
- **FR-006**: New questions MUST NOT duplicate existing built-in questions or each other: no two built-in questions may share normalized text or title, and near-duplicates (heavy word overlap) MUST be reviewed and removed or rewritten.
- **FR-007**: New strategy and org-design questions MUST point at the leadership-and-strategy rubric, as the existing ones do.

**Files and validation**

- **FR-008**: The question file format MUST gain three optional keys: `why_asked` (text), `pitfalls` (list of text) and `references` (list of sources with `title` required and optional `author`, `publisher`, `year`, `url`, `accessed`). Files without them stay valid.
- **FR-009**: Validation errors in the new keys MUST name the file and the field path (for example `references.0.url`).
- **FR-010**: Editing a question in the app MUST keep its `why_asked`, `pitfalls` and `references` unchanged in the saved file (built-in copies and library files).

**Screens and AI context**

- **FR-011**: The question detail screen MUST show "Why interviewers ask this" when present, the existing signals and follow-ups, "Common pitfalls" when present, and "References" when present (each reference as title, author or publisher, year; a link when it has an address, with its read date).
- **FR-012**: The question list and search MUST keep working with the larger bank; the list response MUST NOT carry the new long fields.
- **FR-013**: The coach's context for a question MUST include why it is asked and its pitfalls when present.
- **FR-014**: The plan's question catalog sent to the AI MUST include questions of every category when the bank exceeds the catalog cap: round-robin by category in taxonomy order, each keeping its bank order, up to the cap.

**Quality**

- **FR-015**: Content checks (counts, required fields, deduplication) MUST run as automated tests that read the bank once, and the full suite MUST stay under 300 s with zero skipped tests.

### Key Entities

- **Question** (existing): gains `why_asked`, `pitfalls`, `references`.
- **Reference**: a cited source for a question: title, optional author, publisher, year, web address and the date it was read.
- **Subcategory** (existing): new entries in `content/taxonomy.yaml` where research shows gaps.

## Success Criteria *(mandatory)*

- **SC-001**: The bank holds at least 280 non-coding built-in questions (33 today), at least 50 per non-coding category and at least 4 per subcategory.
- **SC-002**: 100% of built-in non-coding questions show a why, signals, pitfalls, follow-ups and at least one reference on their detail page.
- **SC-003**: The whole built-in library loads with zero validation issues.
- **SC-004**: Zero pairs of built-in questions share normalized text or title, and the near-duplicate check finds no pair above the review threshold.
- **SC-005**: Filtering by any of the 8 levels leaves at least 5 questions in every non-coding category.
- **SC-006**: The full test suite stays green, under 300 s, with zero skips.

## Assumptions

- Research uses public engineering and hiring blogs, company hiring guides and widely known hiring and management books; books may be cited from general knowledge by title and author, never quoted.
- References are attached per question; a common question cites a couple of representative sources rather than every one.
- The new fields are edited by hand in the file (like the coding block of 021); the edit form does not gain inputs for them in this feature.
- Coding questions and their fields are untouched (feature 034).
- The import keeps reading only the fields it read before.
