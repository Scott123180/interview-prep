# UI: Practice for a role (011)

## Practice, All options (`/practice`)

- "Practice for" radio group (replaces the "Generic level only" placeholder): "General" (checked
  by default) and one radio per active role (not archived, not closed), sorted by company,
  labelled "<Company> · <Level>" (mapped level name) or "<Company> · <Title>".
- With a role selected:
  - select "Round": "No specific round" + upcoming rounds ("Onsite · Jan 14" / name alone when
    undated). Changing it re-applies the type and persona hints.
  - level note (`p.hint`): suggested → "Suggested level, not confirmed. Confirm it on the role
    page." with link "role page" (`/roles/<slug>`); none → "No level set for this role yet. Set it
    on the role page."
  - type note when the round names a type not available yet: "<Type> rounds arrive in M7, so the
    type was not changed."
  - privacy line replaces the generic one: "Sent to the interviewer: your typed answers, and this
    role's company, title, level, confirmed themes and round. Your scratchpad stays on this
    computer."
- Query `?role=<slug>&round=<name>` preselects; unknown role → General; unknown round → No
  specific round.
- Live screen header hint adds "For <Company>" when `labels.role` is set.

## Role page, Prep tab (`/roles/:slug?tab=prep`)

Replaces "Practice for this role arrives later in M3."

1. **Themes card** (`region` "Themes from the job description"):
   - no job description: "Add a job description to find its themes." + link "Edit details".
   - none yet: privacy line "Sends the company, title and job description to <Provider> ·
     <model> · <effort> (the Extraction job)." + primary button "Extract themes"; busy
     "Extracting themes…" (`aria-busy`).
   - themes: list (`ul` "Themes"): each item name (bold), keywords line, quote as `<q>` or "Added
     by you"; status tag "Suggested · not confirmed" or "Confirmed ✓"; "<n> left out: their quote
     is not in the job description." when `leftOut > 0`; line "Extracted with <provider> ·
     <model> · <effort> on <Mon D>".
   - stale: `notice-warning` "The job description changed since these themes were extracted." +
     "Extract again".
   - actions: suggested → primary "Confirm themes", "Edit"; confirmed → "Edit", "Extract again".
   - edit mode (form "Edit themes"): per theme inputs "Theme <n> name", "Theme <n> keywords"
     (comma separated), button "Remove theme <n>"; "Add theme"; primary "Save themes" (saving
     confirms), "Cancel"; errors in `role="alert"`.
   - failure: `role="alert"` with the message + "Try again".
   - invalid file: `notice-warning` "<file>: <field>: <message>".
   - hint: "Confirmed themes steer which questions come first and are shared with the interviewer."
2. **Upcoming rounds** (`region` "Upcoming rounds"): list of rounds: date (or "No date"), name,
   type ("Behavioral", "Type not known", or "System design · coming in M7"), link "Practice this
   round" (`/practice?role=<slug>&round=<name>`, accessible name "Practice this round: <name>").
   Empty: "No upcoming rounds." Below: link "Practice for <Company>" (`/practice?role=<slug>`).
3. **Recent sessions** (`region` "Recent sessions"): up to five rows: link "<Wed, Dec 9>" to
   `/history/<id>`, facts "<Type> · <round or 'No round'>", signal tag ("Lean hire" / "Not
   graded"); "See all in History" (`/history?role=<slug>`). Empty: "No sessions for this role
   yet."
4. **Readiness** card: "Readiness by round arrives with your prep plan in M4." + badge "Coming in
   M4".

## Timeline

`practiced` events: "Practiced <round> (<Type> mock)" with a link "session" to `/history/<id>`.

## History

- Filter select "Role" ("All roles"), after Persona; `?role=<slug>`.
- Row facts gain "for <Company>" first when the session was for a role.
