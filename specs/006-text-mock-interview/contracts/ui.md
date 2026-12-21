# UI: Practice, live session, session ended (006)

## /practice (wireframe `setup`) — inside the app layout

- `h1` "Practice". Tabs (`role="tablist"`, label "Practice"): "Coach's pick", "All options";
  opens on All options (D-074). Coach's pick panel: "Recommendations from your coach arrive in
  M4." + badge "Coming in M4" + button "See all options".
- All options panel, a form with radio groups (`fieldset` + `legend`, native radios styled as
  chips):
  - "Interview type": one radio per taxonomy category (name + description); System design and
    Coding disabled with "Coming in M7"; "Full loop" disabled with "Coming in M8".
  - "Level": radios grouped "Engineering manager" / "Individual contributor" (scale track names).
  - "Practice for": "Generic level only" (checked) and the note "Practice for a role arrives in M3."
  - "Interviewer": one radio per persona (name); then "Pushback": Low / Medium / High (resets to
    the persona's value when the persona changes); persona description shown as a hint.
  - "Questions from": Category / Collection / One question / Random. Category → select "Subcategory"
    ("All <category>" + subcategories). Collection → select "Collection" (Never practiced first,
    then file collections). One question → select "Question" (questions of the type's category,
    or the prefilled question). Hint "Never practiced questions come first."
  - "Length": 1 question, 3 questions, 5 questions, 15 min, 35 min, 45 min, 60 min (35 min
    default).
  - "Feedback": "At the end" (checked); "After each answer" disabled "Coming with the feedback
    report"; "Live coach hints" disabled "Coming in M4".
  - "Answer by": "Typing" (checked); "Push to talk", "Hands-free" disabled "Coming in M5".
  - Note: "Your typed answers go to the AI provider set for the Interviewer job in Settings. Your
    scratchpad stays on this computer."
  - Primary button "Start interview"; error text in a `role="alert"` paragraph next to it.
- Query `?question=<id>` (from question detail) prefills type and source (D-076); router state
  `{ setup }` (from "Practice again") prefills everything.
- Empty states: no personas → "No interviewer personas found. Add one in personas/ in your
  library." and Start disabled.

## /live/:id (wireframe `live-behavioral`) — focus mode, no app navigation

- Own `<main>`; `h1` "<Type> · <Persona>" (e.g. "Behavioral · Hiring manager").
- Header: tag "Question N of M" (or "Starting…" before the first), time ("18:42 left", "Time's up",
  or "12:05 elapsed"), "Interviewer: Claude · claude-opus-5-5 · low" hint, buttons "Pause" /
  "Resume" and "End interview" (confirm dialog "End the interview now? Your transcript is saved.").
- Conversation: `role="log"` labelled "Conversation"; messages labelled "Interviewer" / "You";
  the streaming message is `aria-busy="true"`; a visually hidden `role="status"` announces each
  completed interviewer turn.
- Answer box: textarea "Your answer"; button "Send answer"; Ctrl/Cmd+Enter sends; disabled with
  reason while the interviewer replies ("The interviewer is replying…"), while paused ("Paused") or
  done. Disabled mic button "Voice answers arrive in M5".
- Failure: `role="alert"` with the plain message + button "Try again".
- Done: "Interview complete." + primary button "See your session" (→ /feedback/:id).
- Interrupted: "This session was interrupted when the app stopped. Its transcript is saved." +
  link "See your session".
- Side panel: "Answer shape" (behavioral and people management) with S/T/A/R items, each
  `aria-label="Situation: found"`/"not yet", and "Words N"; open-ended shows "Words N" only.
  "Scratchpad": textarea "Scratchpad" with hint "Private notes, saved with the session and never
  sent to the interviewer." and a "Saved" status.
- 360 px: the side panel stacks below the conversation.

## /feedback/:id (session ended) — inside the app layout

- `h1` "Session saved"; facts: type, persona, level, "N questions", duration, status
  ("Completed" / "Ended early" / "Interrupted"); file path in `<code>`.
- Card "Feedback report": "Grading against the rubric arrives in the next feature (007)." + badge.
- Links: "Back to Practice", "Practice again" (same setup).

## Question detail (003 screen)

- "Practice this question" is a link to `/practice?question=<id>` for available categories; for
  system design and coding it is a disabled button with badge "Coming in M7".
