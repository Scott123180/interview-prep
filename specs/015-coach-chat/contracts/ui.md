# UI: Coach chat (015)

## Coach (`/coach`, `/coach/:id`, wireframe `coach`)

- `h1` "Coach". Mode chips: `radiogroup` "Mode" with Ask anything, Weekly check-in, Debrief a
  session, Prep a question. Choosing one starts a new conversation (`/coach?mode=…`).
- Subject line under the title: Debrief → "Debrief: <session label>" or a select "Session to
  debrief" (newest 20 sessions); Prep → "Prep: <question title>" or "Open a question in the
  Question bank and choose Prep with coach." with a link. Missing subject: "This session was
  deleted." / "This question was deleted."
- Chat: `role="log"` labelled "Conversation"; each message an article with "You" / "Coach"; the
  streaming reply in an `aria-live="polite"` region; a stopped reply shows "(stopped)".
- Proposal card (`region` "Proposed plan change"): `<b>Proposed plan change</b>`, the summary,
  `PlanDiff` (014; heading "What “<summary>” changes"), warnings, buttons Apply (primary) and
  Dismiss. Applied: "Applied. Undo any time from What changed." + button "Undo" + link "Open plan".
  Undone: "Applied, then undone." Dismissed: "Dismissed." Invalid: the problem as a `notice`.
  No plan: "There is no plan to change yet." Stale Apply: the message `role="alert"`, the new
  preview shown.
- Composer: textarea "Message the coach" (max 4,000), button "Send" (primary), while streaming
  the button is "Stop" ("Stop the reply"). Failure: `role="alert"` with the plain message and
  "Try again".
- Side panel (`complementary` "The coach can see"): checkboxes "Prep plan", "Roles" (with a
  `group` "Which roles" of role checkboxes when on), "Recent sessions and reports", "Inbox items",
  "Story bank" (disabled, "coming with the story bank"); the summary paragraph "Sent with your next
  message: …" or "Only your messages are sent."; "unchanged since your last message" when so;
  `details` "See exactly what is sent" with the text in a `pre`; the line "Coach runs on
  <Provider> · <model> · <effort> effort" with a link "Change" to `/settings`.
- Conversations (`region` "Conversations"): list newest first, each a link "<title>" with mode and
  day, and a button "Delete <title>" (confirm dialog "Delete this conversation? Its file is
  removed."); issues listed with the file and field. "New conversation" link.
- No library: "Choose a library folder in Settings first." with a link; the composer disabled.

## Entry points

- Feedback report (`/feedback/:id`), Next steps card: link "Debrief with coach"
  (`/coach?mode=debrief&session=<id>`) replacing the M4 note; also shown under the report header.
- Today: link "Ask the coach" (`/coach`) in the header row; when `coach.checkInDue`, a card
  `region` "Weekly check-in": "Review your week with the coach." + link "Check in"
  (`/coach?mode=check-in`).
- Catch-up (`/plan/catch-up`): link "Talk it through" (`/coach?mode=check-in&from=catch-up`) next
  to Apply (secondary).
- Question detail: link "Prep with coach" (`/coach?mode=prep&question=<id>`).
- Navigation: Coach is a built screen (no placeholder).
