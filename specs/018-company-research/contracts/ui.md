# UI contract: Company research (018)

## Role › Research tab (`/roles/:slug?tab=research`)

Regions and names (for tests and screen readers):

- **No brief** — region "Company research": a paragraph on what research does; the privacy line
  "Sent to the research provider: company, role title, level and the job description text. Nothing
  personal." and "Runs on <provider> · <model> · <effort>. Takes a few minutes. It only runs when
  you press the button."; primary button "Research this company".
- **Running** — status text "Researching <Company>… <m:ss>" (live region, polite) and "This
  usually takes a few minutes. You can leave this page; it keeps going."; the primary button is
  disabled with the label "Researching…".
- **Failure** — alert with the failure message and button "Try again"; an earlier brief stays
  shown below.
- **Invalid brief** — alert "Fix <file> first: <field>: <message>" and "Refresh".
- **Brief** — summary row (region "Research summary"): "5 sections · <k> sources · researched
  <date>", the age ("Researched today" / "Researched 1 day ago" / "Researched N days ago"), a
  "Stale" tag when older than 30 days, model line "By <provider> · <model> · <effort>", the
  dropped line "<n> findings without a source were left out." when n > 0, and the primary button
  "Refresh". When the role's company differs from the brief's: "Researched as <old company>."
- **Section cards** — one region per section named by its label; a list of findings; each finding
  ends with citations `[1]` `[3]`: links (`target="_blank"`, `rel="noreferrer"`) named
  "Source 1: <title>"; the card footer "<k> sources". An empty section says "Nothing found with a
  source."
- **Suggestion cards** (region "Suggestions from research"), each its own region:
  - "Company values": list of values (name — description, citations). Pending: buttons "Add to
    grading" and "Dismiss". Accepted: "Added to behavioral grading for this role ✓" and "Remove
    from grading". Dismissed: "Dismissed" and "Undo dismiss".
  - "Interviewer persona": name, pushback, description, citations. Pending: "Add persona",
    "Dismiss". Accepted: "Added to practice for this role ✓" with a link "Practice for <Company>".
  - "Reported questions": list (text, citations) with the "Unverified" tag. Pending: link-button
    "Review questions" (to `/question-bank/import?research=<slug>`) and "Dismiss". Accepted:
    "Added to Reported: <Company>" linking to the collection.
  - "Level hint", "Process hint": text and citations; pending: "Dismiss"; dismissed: "Undo
    dismiss". Note: "Never applied automatically. Change the level or rounds on Overview."
- Footer: "Saved to roles/<slug>/research/."
- Status line after an action ("Values added to grading.", "Persona added.", "Dismissed.").

## Role › Overview

- Under the Level card and under the Interview process card, while the hint is pending: a note
  region "From research" with the text, citations and "Dismiss".

## Role › Timeline

- `researched`: "Researched the company (<n> sources)".
- `research`: accepted values "Research: added company values to grading — <text>"; removed
  values "Research: removed company values from grading"; accepted persona "Research: added the
  persona <text>"; accepted questions "Research: added <text>"; dismissed "Research: dismissed the
  <finding label> — <text>"; restored "Research: brought back the <finding label>".

## Import (`/question-bank/import?research=<slug>`)

- Opens at the review step with the rows from `GET …/research/questions`; source label
  "<Company> research"; the confirm button imports through `POST …/research/questions`; Done says
  "Added to Reported: <Company>" and offers "Back to research" (`/roles/<slug>?tab=research`).

## Question bank

- List rows and the detail page show the tag "Unverified" for `verified === false`; the detail
  page shows "Reported by candidates, not verified. Source: <link>" (link opens in a new tab).
- Source filter offers "Research".

## Practice

- A persona with `role` appears only when the setup's role is that role, labelled "<name> (from
  research)". Choosing a role whose research persona exists and whose round names no persona
  selects it.

## Feedback report

- When `report.values` is set: "Graded with <Company>'s values: A · B · C" under the rubric line;
  the dimension "Company values" is listed with the other dimensions.
