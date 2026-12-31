# Feature Specification: History polish (coach chats, plan weeks, plan tags)

**Feature Branch**: `030-history-polish`

**Created**: 2026-12-31

**Status**: Draft

**Input**: Roadmap feature 030 (M9 Polish): "Coach conversations in History: listed, searchable, with a 'Coach chats' filter; sessions grouped by plan week with plan tags (wireframe history notes; left out in D-104)". Screen: `history`.

## Source of the requirements

Your feedback after M8, logged in `docs/decisions.md` (source "M9 input"):

- **D-430**: add the earlier proposed items, including coach chats and plan-week grouping in History.

Earlier deferrals this feature closes: D-104 (008 left out plan tags and coach chats) and D-105 ("plan weeks replace [calendar weeks] in M4").

Wireframe `history`:

- Purpose: "The permanent record of every session and coach conversation, grouped by plan week."
- Note 2: "Filters by type, role, persona, plan, date; full-text search across transcripts. Coach chats are included." The filter row shows a "Coach chats" chip next to the type chips.
- Note 3: "Session row ... Shows whether it satisfied a plan item." Rows show a "plan ✓" tag.
- The list heading reads "This week · plan week 1". A coach row reads "Dec 17 · Coach · weekly check-in · 12 min" with a "plan changed" tag and "Moved a design mock forward. See change".

What exists today:

- **008 History**: sessions only, newest first, grouped by calendar week (Monday start, local time) under "This week", "Last week", "Week of Nov 30"; filters for type, subcategory, persona, role (011), grading and dates kept in the address; transcript search that ignores case and accents and shows one snippet with the matches marked; a summary line "N sessions" / "N of M sessions". Each row links to its session page; loop rounds link to their loop (023).
- **015 Coach**: each conversation is one file in the library's `coach/` folder with its mode, title, start and last-change times, an optional subject (a session, a question or an offer), the plan changes it proposed with their state (pending, applied, dismissed, invalid), and the messages. A conversation opens on the Coach screen at its own address.
- **012 Plan**: one plan, starting on a Monday and lasting 1 to 12 weeks; mock and drill items are marked done by a matching session (worked out when read, never stored).

## Clarifications

### Session 2026-12-31

- Q: Should a coach row show how long the conversation lasted (the wireframe's "12 min") or how many messages it holds? → A: The message count. A conversation can be picked up again days later, so the time from its first to its last message is not how long you talked; the count is always true (FR-002).
- Q: Which date places a coach conversation in the list and the week groups: when it started or when it last changed? → A: When it started, like sessions; continuing it later does not move it, so the record stays stable (FR-001, Edge Cases).
- Q: Should the Role filter keep coach conversations that concern that role (an offer conversation, a debrief of that role's session)? → A: No. Role, like type, subcategory, persona and grading, describes sessions; any of them lists sessions only. Coach conversations are found by Type "Coach chats", dates and search (FR-007).
- Q: How are weeks outside the current plan headed, and is there an "Earlier · archived plan" group as in the wireframe? → A: Weeks before the plan started, after it ended, or with no readable plan keep 008's calendar headings; there is no archived-plan group, because the app keeps one plan and no archive (FR-008, Assumptions).
- Q: What does the Plan filter offer? → A: "Any", "Counted for the plan" (sessions that marked a plan item done; no coach conversations) and "Plan week 1" to "Plan week N" (sessions and conversations started in that week); it appears only when a readable plan exists (FR-010).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See coach conversations in the record (Priority: P1)

I open History. Alongside my practice sessions I see my coach conversations, in date order, in the same week groups. Each coach row says when it started, that it is a coach conversation, its mode ("Weekly check-in") and title, and how many messages it holds. If the coach changed my plan in that conversation, the row carries a "Plan changed" tag and says what changed, with a link to the plan. Selecting the row opens that conversation on the Coach screen.

**Why this priority**: the wireframe calls History the permanent record of every session and coach conversation; coach conversations are where plan changes and debriefs happen and today they cannot be found from History.

**Independent Test**: with two sessions and one coach conversation in the library, open History and see three rows in date order; select the coach row and land on that conversation on the Coach screen.

**Acceptance Scenarios**:

1. **Given** a library with sessions and coach conversations, **When** I open History, **Then** sessions and conversations are listed together, newest first by start, within the week groups.
2. **Given** a coach conversation, **When** its row is shown, **Then** it shows the start date as a link, "Coach", the mode name, the title and the message count ("1 message" / "6 messages").
3. **Given** a conversation in which a proposed plan change was applied, **When** its row is shown, **Then** it carries the tag "Plan changed" and a line with each applied change's summary and a "See plan" link to the Plan screen; a conversation whose proposals were only dismissed or are pending carries no tag.
4. **Given** a coach row, **When** I select its date link, **Then** the Coach screen opens on that conversation.
5. **Given** a coach conversation file that cannot be read, **When** I open History, **Then** it is not listed and History still loads (the Coach screen reports the file).
6. **Given** a library with coach conversations but no sessions, **When** I open History, **Then** the conversations are listed instead of "No sessions yet."

---

### User Story 2 - Search and filter across sessions and coach chats (Priority: P1)

I type a word in "Search transcripts" and the results include coach conversations whose title or messages contain it, each with a snippet showing the match, just like sessions. In the Type filter I can choose "Coach chats" to see only coach conversations. Filters that only describe sessions (a specific type, subcategory, persona, role or grading) show sessions only; the dates and search apply to both.

**Why this priority**: the note asks for full-text search with coach chats included; the coach's advice is worth finding again.

**Independent Test**: search for a word that appears only in a coach conversation and see that conversation with a marked snippet; choose Type "Coach chats" and see only conversations; choose Type "Behavioral" and see no conversations.

**Acceptance Scenarios**:

1. **Given** a coach conversation whose messages contain "canary", **When** I search "Canary", **Then** the conversation is listed with a snippet in which "canary" is marked, ignoring case and accents as for sessions.
2. **Given** a search with several words, **When** results are listed, **Then** a conversation is listed only when its title and messages together contain every word.
3. **Given** the Type filter, **When** I open it, **Then** "Coach chats" is offered after the interview types whenever the library holds at least one readable coach conversation.
4. **Given** Type "Coach chats", **When** the list updates, **Then** only coach conversations are listed, and the Subcategory, Persona, Role and Grading filters, which do not apply, are not offered.
5. **Given** a session-only filter (a type, subcategory, persona, role or grading), **When** the list updates, **Then** no coach conversation is listed.
6. **Given** From and To dates, **When** the list updates, **Then** coach conversations are kept or dropped by the local day they started, as sessions are.
7. **Given** filters and a search, **When** I reload the page or share its address, **Then** the same filters apply (they stay in the address, as in 008).

---

### User Story 3 - Sessions grouped by plan week, with plan tags (Priority: P2)

When I have a plan, the week headings show which plan week each week was: "This week · plan week 2", "Last week · plan week 1". Weeks before the plan started or after it ended keep the calendar headings. A session that counted for a plan item carries a "Plan ✓" tag naming the item. A "Plan" filter shows only sessions that counted for the plan, or only one plan week.

**Why this priority**: it ties the record to the plan the coach built, but History works without it.

**Independent Test**: with a plan that started last Monday and sessions in this week, last week and the week before the plan, see "This week · plan week 2", "Last week · plan week 1" and a calendar heading; a session that completed a plan drill shows "Plan ✓".

**Acceptance Scenarios**:

1. **Given** a plan whose weeks cover a week with sessions or conversations, **When** History lists that week, **Then** its heading is the calendar heading followed by " · plan week N".
2. **Given** a week outside the plan's weeks, or no plan, or a plan file that cannot be read, **When** History lists that week, **Then** its heading is the calendar heading only ("This week", "Last week", "Week of Nov 30").
3. **Given** a session that marked a plan item done, **When** its row is shown, **Then** it carries the tag "Plan ✓", and the item's title is available to screen readers and on hover ("Counted for the plan: <item>").
4. **Given** a plan, **When** I open the Plan filter, **Then** it offers "Any", "Counted for the plan" and "Plan week 1" to "Plan week N" for the plan's weeks; without a plan the Plan filter is not offered.
5. **Given** Plan "Counted for the plan", **When** the list updates, **Then** only sessions that marked a plan item done are listed (no coach conversations).
6. **Given** Plan "Plan week 2", **When** the list updates, **Then** only sessions and conversations that started in plan week 2 are listed.

---

### User Story 4 - Know what the list holds (Priority: P3)

The line above the list counts sessions and coach chats separately, so I can tell what a filter left out.

**Acceptance Scenarios**:

1. **Given** no filters, **When** the list shows 4 sessions and 2 coach chats, **Then** the line reads "4 sessions · 2 coach chats"; with no coach conversations it reads "4 sessions" as before.
2. **Given** filters, **When** some rows are hidden, **Then** the line reads e.g. "3 of 4 sessions · 1 of 2 coach chats", leaving out a kind the filters exclude entirely (Type "Coach chats" reads "1 of 2 coach chats").

### Edge Cases

- A coach conversation is listed by when it started, even if it was continued in a later week.
- A conversation with no messages yet (a file written by hand) shows "0 messages".
- A session or conversation that starts on the plan's first Monday is in plan week 1; one that starts on the day after the plan's last week is outside the plan.
- The plan file hand-edited so that it starts on a day other than Monday: plan week N starts on the plan's start day plus 7 × (N − 1) days, and grouping follows plan weeks for days inside the plan.
- A plan item marked done by hand does not tag any session; only items done by a session tag that session.
- An address with an unknown Plan value (hand-edited) is ignored, as unknown grading values are.
- A coach file renamed to a name the app cannot open is treated as unreadable and not listed.
- A running interview and a conversation the coach is still answering are listed like any other.
- Deleting a session from its session page still works as before; deleting coach conversations stays on the Coach screen.
- The Roles screen's list of a role's sessions (which asks History for that role) is unchanged: the role filter shows sessions only.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: History's Sessions tab MUST list readable coach conversations from the library together with sessions, newest first by start time, under the same week headings.
- **FR-002**: A coach row MUST show the local start date as a link that opens the conversation on the Coach screen, then "Coach", the mode name, the title and the message count.
- **FR-003**: A coach row MUST carry the tag "Plan changed" when at least one of the conversation's proposals was applied, followed by a line listing the applied proposals' summaries and a "See plan" link to the Plan screen.
- **FR-004**: Coach conversation files that cannot be read or checked MUST be left out of History without failing the list.
- **FR-005**: Search MUST match coach conversations on their title and message texts with the same rules as sessions (case and accents ignored, every word required), and MUST show one snippet per matching conversation with every match marked.
- **FR-006**: The Type filter MUST offer "Coach chats" (after the interview types) when at least one readable coach conversation exists; choosing it MUST list only coach conversations and MUST hide the Subcategory, Persona, Role and Grading filters.
- **FR-007**: A type, subcategory, persona, role or grading filter MUST list sessions only; the From and To dates and the search MUST apply to sessions and conversations alike, by the local day each started.
- **FR-008**: When a readable plan exists, each week group whose week falls within the plan's weeks MUST be headed by its calendar heading followed by " · plan week N"; other weeks MUST keep the calendar heading.
- **FR-009**: A session that marked a plan item done MUST carry the tag "Plan ✓", with "Counted for the plan: <item title>" (all such items) given as hover text and to screen readers.
- **FR-010**: When a readable plan exists, a Plan filter MUST offer "Any", "Counted for the plan" and one choice per plan week; "Counted for the plan" lists only sessions that marked an item done; a plan week lists only sessions and conversations that started in it. Without a plan the filter MUST NOT be offered, and a plan value in the address is ignored.
- **FR-011**: All filters, including "Coach chats" and Plan, MUST stay in the page address as in 008; a malformed Plan value MUST be ignored.
- **FR-012**: The summary line MUST count sessions and coach chats separately ("N sessions · M coach chats", "N of M …" when filtered), leaving out the coach part when the library has no conversations and leaving out a kind the filters exclude entirely.
- **FR-013**: History MUST read coach conversations and the plan from their existing files only; no new file is written and no file format changes.
- **FR-014**: History MUST reflect coach conversations added, edited or removed since the last visit at each load, re-reading only the files that changed.
- **FR-015**: When the library holds no sessions and no conversations, History MUST keep 008's empty states; with conversations but no sessions it MUST list the conversations.
- **FR-016**: Other users of the History list (the Roles screen's role sessions) MUST keep working unchanged.
- **FR-017**: The new rows, tags and filters MUST be keyboard and screen-reader accessible and work at 360 px width.

### Key Entities

- **Coach chat entry**: one coach conversation as History shows it: id, title, mode, start time, message count, applied plan change summaries, plan week (or none), and the search snippet when searching.
- **Session entry (extended)**: 008's session row plus its plan week (or none) and the plan items it counted for.
- **Plan span**: the plan's start day and number of weeks, used for week headings and the Plan filter.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every readable coach conversation in the library appears in History and opens on the Coach screen in one selection.
- **SC-002**: A search across 300 sessions and 300 coach conversations returns results in under one second on the developer machine.
- **SC-003**: With a plan, every week inside the plan's span shows its plan week number, and every session that counted for a plan item shows the "Plan ✓" tag.
- **SC-004**: Filtering to "Coach chats" shows only conversations, and every session-only filter shows no conversations.

## Assumptions

- Only the current plan (`plans/main`) exists; there are no archived plans, so the wireframe's "Earlier · October practice cycle (archived plan)" group is out of scope. Weeks before the current plan keep calendar headings.
- Session rows keep opening the session page (D-104); expandable rows are out of scope.
- Coach conversations stay deletable only from the Coach screen.
- The Trends tab and the session page are unchanged.
- The plan's progress (which session marked which item) is the plan's own derived view (012), reused as is.
