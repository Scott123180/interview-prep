# Feature Specification: Coach chat

**Feature Branch**: `015-coach-chat`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature 015-coach-chat (roadmap M4): Coach modes (ask, check-in,
debrief, prep a question), plan-change proposals with Apply, context toggles. Screen `coach`
(notes 1-3) and the README decision 'Suggestions, not silent changes'. Streamed replies through
the coach AI job, coach behavior in prompt files (a shared system prompt and one per mode).
Context toggles for plan, roles (which ones), recent sessions and feedback, inbox items and
stories (disabled until M6), with a plain summary of what is sent and which provider, model and
effort the coach runs on; context built from files on each turn and bounded in size. Plan-change
proposals as a structured block at the end of a reply, validated, previewed with 014's diff and
PlanDiff, applied through the re-plan path with one change-log entry (source coach) and one Undo.
Conversations saved as library files, listed, resumed (transcript replayed) and deleted. Entry
points: Debrief with coach (feedback report), Ask the coach and a weekly Check in nudge (Today),
Talk it through (catch-up), Prep with coach (question detail). Typed failures, Try again, no
fallback, Stop while streaming."

## Clarifications

### Session 2026-12-22

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`
(D-220 to D-224).

- Q: Which sources are on by default in each mode? → A: Ask and Check-in: plan, all active roles
  and recent sessions on; Debrief: plan, recent sessions and only the session's role (if any) on;
  Prep: plan, roles and sessions off (its subject is the question and your own earlier answers).
  Inbox items are off by default in every mode, because they hold emails and notes; stories are
  unavailable until M6.
- Q: How does a plan-change proposal reach the app: a block in the streamed reply, or a second
  structured call after each reply? → A: A block at the end of the streamed reply
  (`<plan-change>` … `</plan-change>` holding JSON), held back from the stream and parsed and
  checked with a schema when the reply ends. No second call per turn.
- Q: May a proposal lower a week's hours below the weekly time (the wireframe's "Week 2: 5 h →
  3 h")? → A: Yes. A "hours" change sets one week's available hours (0 up to the weekly time plus
  20 h), saved as that week's added minutes, which may now be negative.
- Q: Is the context sent again with every message? → A: It is built from the files for every
  message, but sent only when it differs from what this conversation last received (the first
  message, after a toggle change or after the files changed, and always after a resume); the
  summary then says "unchanged since your last message".
- Q: What happens to the wireframe's other controls (Question bank and Résumé toggles, the
  "This week" box, the microphone, the Offers chip)? → A: Left out: the question bank is sent only
  as Prep's subject, there is no résumé yet, the plan line of the summary carries this week's
  progress, the microphone arrives with voice (M5) and Offers later. The live-session hint stays
  deferred.

## User Scenarios & Testing *(mandatory)*

The person prepares for interviews with a plan (012), sessions and reports (006-008), roles
(009-011) and an inbox (010). The coach is the one place to talk all of it through: ask a
question, review the week, debrief a session, or get help shaping an answer. The coach reads only
what the person allows, says exactly what it sends, and never changes the plan on its own: a
change it suggests is a card with a full preview that the person applies or dismisses.

### User Story 1 - Ask the coach, choosing what it can see (Priority: P1)

On the Coach screen I type a question about my prep and the coach's reply appears as it is
written. Beside the chat I see what the coach can see (my plan, my roles and which ones, recent
sessions and reports, inbox items; stories greyed out as "coming with the story bank") and a plain
line of exactly what will be sent with my next message, plus which provider, model and effort the
coach runs on. I can switch any source off; the summary updates at once.

**Why this priority**: The chat and the privacy controls are the feature's core; every other mode
builds on them.

**Independent Test**: With the fake provider, switch every source off, read the summary ("Only your
messages are sent"), send a message, see the scripted reply stream in, and check that the request
the provider received holds no plan, role, session or inbox text.

**Acceptance Scenarios**:

1. **Given** the Coach screen in Ask mode, **When** I send "How should I split my time this week?",
   **Then** my message shows in the chat, the coach's reply appears piece by piece, and the input is
   ready for the next message when it ends.
2. **Given** the plan and roles are switched on, **When** I read the summary, **Then** it names the
   parts sent (for example "Your plan: week 2 of 3, 6 items · Roles: Northwind Robotics, Kestrel
   Health · Recent sessions: 4 with reports") and the coach's provider, model and effort.
3. **Given** every source is switched off, **When** I send a message, **Then** the summary reads
   "Only your messages are sent." and nothing besides my message and the earlier conversation
   leaves the machine.
4. **Given** I switch the roles source on, **When** I untick one role, **Then** only the ticked
   roles are named in the summary and sent.
5. **Given** a reply is streaming, **When** I press Stop, **Then** the reply stops where it is, is
   kept marked "stopped", and I can send a new message.

---

### User Story 2 - A proposed plan change I can preview, apply and undo (Priority: P1)

When the coach suggests changing my plan, its reply ends with a card "Proposed plan change": a
one-line summary and the same preview the re-plan screen shows (items dropped, moved, added with
reasons, hours per week, effect on readiness targets, warnings). I press Apply or Dismiss. Apply
changes the plan once, adds one entry to What changed marked as from the coach, and one Undo
reverts it. Nothing changes unless I press Apply.

**Why this priority**: Constitution VI and wireframe note 2; this is how the coach "adapts the
plan" in M4.

**Independent Test**: Script a reply that ends with a proposal block (drop one item, move another a
week); check the card's preview, Apply, the plan file, the change-log entry with source coach,
then Undo restores the plan.

**Acceptance Scenarios**:

1. **Given** a reply ending with a valid proposal, **When** it finishes, **Then** the card shows the
   summary, each change with its reason, the hours per week before and after, and Apply / Dismiss;
   the block itself is never shown as text.
2. **Given** the card, **When** I press Apply, **Then** the plan holds the change, What changed
   lists one entry "Coach: <summary>" with one line per change, and the card says "Applied" with an
   Undo.
3. **Given** an applied proposal, **When** I press Undo (on the card or in What changed), **Then**
   the plan is as before and the card says "Applied, then undone".
4. **Given** the card, **When** I press Dismiss, **Then** nothing changes and the card says
   "Dismissed".
5. **Given** the plan changed after the card was shown (an item done, another change applied),
   **When** I press Apply, **Then** it is refused with "Your plan changed since this preview. Look
   at the new preview before you apply." and the card shows the new preview.
6. **Given** a proposal whose block cannot be read, **When** the reply ends, **Then** the reply text
   is kept and a note says "The coach suggested a plan change, but it could not be read." without
   Apply.
7. **Given** a proposal naming an item that is not in the plan, a past week or a done item, **When**
   it is checked, **Then** those changes are left out and listed as warnings; if none is left the
   card says why it cannot be applied.
8. **Given** a proposal that would break a plan rule (a non-practice day, too many mocks, below the
   foundation floor, over a week's time), **When** it is checked, **Then** the rules are enforced as
   for a re-plan (days moved to the nearest practice day, items the coach added or moved in trimmed
   until the week holds) and the preview says what was enforced.

---

### User Story 3 - Debrief a session from its report (Priority: P1)

On a feedback report I press "Debrief with coach". The Coach screen opens in Debrief mode for that
session: the summary says the session's transcript and report are sent. The coach talks through
what went well and what to work on, and may propose adding practice to my plan.

**Why this priority**: The roadmap's main journey (report → debrief → plan change) and the
replacement for D-099's placeholder.

**Independent Test**: From a fixture session's report, open the debrief, send a message, see the
scripted reply with a proposal, Apply, see the plan updated, Undo.

**Acceptance Scenarios**:

1. **Given** a session with a report, **When** I press "Debrief with coach", **Then** the Coach screen
   opens in Debrief mode titled with the session, and the summary includes "This session: transcript
   and report".
2. **Given** a debrief, **When** the coach replies, **Then** the request it received held the
   session's transcript and report, and no other session's transcript.
3. **Given** Debrief mode without a chosen session, **When** I open it, **Then** I can pick one of my
   recent sessions before sending.

---

### User Story 4 - Weekly check-in (Priority: P2)

Once a week Today nudges me to "Check in". The check-in reviews the week: what I did and missed,
whether I am behind, upcoming rounds, and one suggested adjustment, usually as a proposal card. On
the catch-up screen, "Talk it through" opens a check-in with the behind state and the options'
previews as context.

**Why this priority**: The wireframe's weekly review; useful once the plan has run for a week.

**Independent Test**: With a plan and no check-in in the last 7 days, Today shows the nudge; the
check-in's request holds the schedule state and the catch-up options' summaries.

**Acceptance Scenarios**:

1. **Given** a plan and no check-in conversation in the last 7 days, **When** I open Today, **Then**
   a "Weekly check-in" nudge links to the Coach in Check-in mode; after a check-in it is gone for 7
   days.
2. **Given** the catch-up screen, **When** I press "Talk it through", **Then** the Coach opens in
   Check-in mode with a starter message ready and the summary naming the schedule state and the
   catch-up options.
3. **Given** no plan, **When** I open Check-in, **Then** the coach can still talk, and the summary
   says there is no plan to send.

---

### User Story 5 - Prep one question with the coach (Priority: P2)

On a question's detail page I press "Prep with coach". The coach helps me outline an answer,
starting from what I said in earlier attempts at that question, and asks me questions rather than
writing a script for me.

**Why this priority**: Valuable, but narrower than the others.

**Independent Test**: From a question with one earlier attempt, open prep, send a message; the
request holds the question and that attempt's answers.

**Acceptance Scenarios**:

1. **Given** a question detail page, **When** I press "Prep with coach", **Then** the Coach opens in
   Prep mode for that question, and the summary includes "This question and your 2 earlier answers".
2. **Given** a question never practiced, **When** I prep it, **Then** the summary says "This question
   (no earlier answers)".

---

### User Story 6 - My conversations are files I can resume and delete (Priority: P2)

Each conversation is saved as a readable file in my library. The Coach screen lists my recent
conversations (title, mode, date). Opening one shows its transcript and proposals; sending a new
message continues it. I can delete one after confirming.

**Why this priority**: Constitution IV, and the coach is only useful if it remembers.

**Independent Test**: Send a message, reload the page, open the conversation from the list, send
again (the provider receives the earlier transcript first), then delete it and see the file gone.

**Acceptance Scenarios**:

1. **Given** I sent a message, **When** I look in the library, **Then** `coach/<date>-<mode>-<slug>.md`
   holds front matter (mode, context sources, provider/model/effort, linked session, role or
   question, proposals with their state) and the transcript under "You" / "Coach" headings.
2. **Given** a saved conversation, **When** I open it and send a message, **Then** the coach answers
   in context: a new streaming conversation first receives the earlier transcript.
3. **Given** a saved conversation, **When** I delete it and confirm, **Then** the file is removed and
   it leaves the list; a conversation with a reply streaming cannot be deleted.
4. **Given** a conversation file edited by hand with an error, **When** the list loads, **Then** it is
   listed with the problem named (file and field) and cannot be resumed until fixed.

---

### User Story 7 - Failures are plain and recoverable (Priority: P2)

If the coach's provider fails (not installed, signed out, usage limit, timeout, cut off mid-reply,
unreadable output), I see the plain message from the AI layer and "Try again". The app never
switches to another provider or model.

**Acceptance Scenarios**:

1. **Given** the provider fails mid-reply, **When** the failure arrives, **Then** the partial reply is
   discarded, the failure message shows with "Try again", and my message stays in the conversation.
2. **Given** the failure, **When** I press Try again, **Then** my last message is sent again on a new
   streaming conversation (the transcript replayed) and the reply streams in.

---

### Edge Cases

- No library folder: the Coach screen says to choose one in Settings; nothing can be sent.
- A message over 4,000 characters, or empty: refused with a plain message before sending.
- Two messages at once in one conversation: the second is refused ("The coach is still answering").
- A reply with text after the proposal block, or two blocks: only the first block counts; text after
  it is kept as reply text.
- A proposal block when the person has no plan: the note says there is no plan to change.
- A proposal referencing the plan when the plan source was off: allowed, but checked against the
  current plan like any other proposal.
- The debrief's session or the prep's question was deleted later: the conversation still opens; its
  subject is shown as missing and is not sent.
- Context larger than the budget: each part is trimmed to its share, newest first, and the summary
  says what was left out ("4 older sessions left out").
- Stop before any text arrived: nothing is saved as the coach's reply; the person's message stays.
- The server restarts mid-reply: the reply is lost; the conversation reopens with the person's last
  message and Try again.
- Undo of a coach change overtaken by a later change: refused as for any plan change (012).

## Requirements *(mandatory)*

### Functional Requirements

**Chat and modes**

- **FR-001**: The Coach screen MUST offer four modes: Ask anything, Weekly check-in, Debrief a
  session, Prep a question. Choosing a mode starts a new conversation.
- **FR-002**: Replies MUST stream into the chat as the coach writes them, through the coach AI job's
  streaming conversation; each mode's behavior comes from its prompt file plus a shared system
  prompt, all files under `prompts/coach/`.
- **FR-003**: A Stop control MUST be available while a reply streams; stopping ends the reply,
  keeps the text so far marked "stopped" (or nothing, if none arrived), and lets the person send
  again.
- **FR-004**: Messages MUST be 1-4,000 characters; one reply at a time per conversation.
- **FR-005**: The debrief MUST send the chosen session's transcript and report (when graded) as its
  subject; without a session chosen the person picks one of their recent sessions.
- **FR-006**: Prep MUST send the question (title, text, follow-ups and signals) and the person's own
  earlier answers to it (newest attempts first, bounded) as its subject; the prompt coaches toward
  an outline in the person's words and does not write a script.
- **FR-007**: Check-in MUST include, when the plan source is on, the schedule state with its reasons,
  this week's done and open items, the next dated rounds and the catch-up options' summaries.

**Context and privacy**

- **FR-008**: The person MUST be able to switch each source on or off: plan; roles, with a choice of
  which roles; recent sessions and reports; inbox items. Stories MUST show as unavailable until the
  story bank exists. Defaults: Ask and Check-in turn on plan, all active roles and sessions;
  Debrief turns on plan, sessions and the session's role; Prep turns everything off; inbox is
  off by default in every mode.
- **FR-009**: The screen MUST show, before sending, a plain summary of what will be sent with the
  next message (each source on with a short count, each source off, the mode's subject) and the
  provider, model and effort the coach job runs on, with a link to Settings; the exact text MUST be
  viewable on request.
- **FR-010**: The context MUST be built from the files on each turn, with a size budget per source
  and in total; what does not fit is left out newest-first-kept, and the summary says what was left
  out. The budget approach is logged.
- **FR-011**: Audio is never sent; inbox items and job descriptions are sent only when their source
  is on, and only within their budget.
- **FR-012**: Toggle changes MUST be saved with the conversation and apply from the next message.
  The context is sent with a message only when it differs from what the conversation last received
  (and always on the first message after opening or resuming); otherwise the summary says it is
  unchanged since the last message.

**Proposals**

- **FR-013**: The coach MAY end a reply with one structured plan-change block (`<plan-change>`
  JSON `</plan-change>`), held back from the stream; it MUST never show as text in the chat or
  the transcript. Changes are: drop an item, move an item to a week (and day), add an item, set a
  week's available hours (0 to the weekly time plus 20 h).
- **FR-014**: A block MUST be checked against a schema; an unreadable block becomes a note without
  Apply.
- **FR-015**: Each change in a readable block MUST be checked against the current plan (the item
  exists, the week is this week or later, the item is not done, values are in range); invalid changes
  are left out and listed as warnings.
- **FR-016**: The plan rules MUST be enforced as for a re-plan before the preview: days off the
  practice days move to the nearest practice day; in each touched week, items the coach added or
  moved in are trimmed (last first) while the week breaks the mock limit, the foundation floor or
  its time; what was enforced is listed.
- **FR-017**: The proposal MUST be shown as a card with its summary and the re-plan preview
  (changes with reasons, hours per week, readiness targets, warnings), and Apply / Dismiss.
- **FR-018**: Apply MUST refuse when the plan changed since the preview (stale), then write the plan
  and one change-log entry (source coach, summary, one detail line per change, the whole previous
  plan) so one Undo reverts it; the card shows Applied with Undo.
- **FR-019**: A proposal's state (pending, applied with its change, dismissed, invalid) MUST be saved
  in the conversation file; an applied change later undone shows as "Applied, then undone".
- **FR-020**: Nothing in the plan changes without Apply.

**Conversations as files**

- **FR-021**: Each conversation MUST be saved as `coach/<date>-<mode>-<slug>.md` in the library, the
  slug taken from the first message, with YAML front matter (mode, title, created, updated, context
  sources, the coach job's provider/model/effort, linked session, question or role, proposals) and a
  readable transcript body, validated at load with errors naming the file and field.
- **FR-022**: The screen MUST list conversations newest first (title, mode, date), open one with its
  transcript and proposals, continue it (a new streaming conversation first receives the transcript),
  and delete it after confirmation.

**Entry points**

- **FR-023**: The feedback report MUST offer "Debrief with coach", replacing the next-steps note.
- **FR-024**: Today MUST offer "Ask the coach", and a "Weekly check-in" nudge when a plan exists and
  no check-in conversation was started in the last 7 days.
- **FR-025**: The catch-up screen MUST offer "Talk it through", opening Check-in with a starter
  message.
- **FR-026**: Question detail MUST offer "Prep with coach".
- **FR-027**: The live-session coach panel and hint button stay out (deferred, logged). The
  wireframe's Question bank and Résumé toggles, "This week" box, microphone and Offers chip are
  left out (logged); this week's progress is part of the plan line of the summary.

**Failures**

- **FR-028**: AI failures MUST show the AI layer's plain message by kind with Try again; no other
  provider or model is tried. A partial reply before a failure is discarded.
- **FR-029**: Without a library the screen says to choose one and sends nothing.

**Quality**

- **FR-030**: The screen MUST be keyboard and screen-reader usable (the chat is a log, the streaming
  reply is announced politely, controls labelled) and work at 360 px wide.

### Key Entities

- **Conversation**: one chat in one mode, saved as a file: id (file name), mode, title, created,
  updated, context sources, the coach job's setting, subject (session, question or role), messages,
  proposals.
- **Message**: who (you or coach), when, text; a coach message may be marked stopped.
- **Context sources**: plan on/off, roles on/off with the chosen roles, sessions on/off, inbox
  on/off; stories unavailable.
- **Context summary**: per source a label, on/off, a short count and what was left out; the subject;
  the total size; the provider, model and effort.
- **Proposal**: belongs to one coach message: summary, the list of changes (drop, move, add, change
  a week's hours), state, the change-log id once applied, problems when invalid.
- **Proposal preview**: the re-plan preview (014) with its basis.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From a feedback report, a person reaches a debrief reply in two presses and one typed
  message.
- **SC-002**: 100% of plan changes the coach suggests are applied only by the person's Apply, each as
  one What changed entry with one Undo.
- **SC-003**: The summary of what is sent matches what the provider received in every tested
  combination of sources (all on, all off, roles partly ticked).
- **SC-004**: The context sent with a message never exceeds its budget (about 24,000 characters),
  whatever the size of the library.
- **SC-005**: A saved conversation reopens with its full transcript and proposals after a restart.
- **SC-006**: The first words of a reply appear as soon as the provider sends them; Stop ends a reply
  within a second.

## Assumptions

- One coach conversation streams at a time per conversation; several conversations may exist.
- The coach's provider, model and effort come from the `coach` job setting (005); the fake provider
  serves tests and E2E.
- Proposal changes are limited to dropping, moving and adding plan items and changing one week's
  available hours; changing rules or layers stays on the plan screen.
- The story bank (M6), voice (M5) and offers (later) are out of scope; the live-session hint is
  deferred.
- Conversations live under `coach/` in the library; a hand-edited file is read on the next list.
