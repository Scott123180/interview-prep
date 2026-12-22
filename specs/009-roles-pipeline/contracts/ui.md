# UI: Roles (009)

## Roles (`/roles`)

- `h1` "Roles", sub-line "<n> active · <m> closed", primary button link "Add role"
  (`/roles/new`; disabled text + Settings link when no library).
- Status line (`role="status"`) for "Moved <company> to <Stage>" and messages passed in navigation
  state ("Added <company>", "Archived <company>").
- Issues notice listing unreadable role files (`file: field: message`).
- Board: six `section` lanes labelled by stage name with a count; each lane a list of cards.
  Empty lanes say "None yet". With no roles at all, a hint "Add the first role you're pursuing".
- Card: link (company, bold) to `/roles/<slug>`; title; level line ("M2 → Senior EM ✓",
  "EM II → Senior EM · unconfirmed", "L6" alone, or nothing); next date line ("Onsite Jan 14");
  closed cards dimmed with "Lesson: …"; a `select` labelled "Stage for <company>". Cards are
  draggable onto lanes.
- "Show archived (<k>)" toggle button (`aria-expanded`) revealing a list of archived roles, each
  with "Restore".

## Add / edit role (`/roles/new`, `/roles/:slug/edit`)

- `h1` "Add role" / "Edit role"; fields: Company*, Title*, Track (EM / IC radios)*, Their level
  name, Stage, Applied on, Next date + Next label, Rounds (rows: name, date, done), People (rows:
  name, relation, email), Links (rows: label, address), Job description (textarea), Notes, Lesson.
- Row lists have "Add round" / "Add person" / "Add link" and a "Remove" per row.
- Primary "Save role"; "Cancel" returns. Field errors under fields (`aria-describedby`), a summary
  `role="alert"`.
- Saving navigates to the role page.

## Role page (`/roles/:slug`)

- "← Roles" link; `h1` company; sub-line title · next date; stage tag; "Edit" link; "Archive"
  (inline confirm) or "Restore" when archived.
- Tabs (`?tab=`): Overview, Research, Prep, Timeline. Research: "Company research arrives in M6."
  Prep: "Practice for this role arrives later in M3."
- Overview:
  - Level card (`region` "Level"): "Their level: M2" (or "not given"), scale steps for the track as
    a list with the current level marked (`aria-current`), the status ("Confirmed ✓",
    "Suggested · not confirmed", "Not set"), confidence tag, rationale, evidence list ("Job
    description: …"), stale warning, effect line once confirmed ("Mocks for this role are graded at
    Senior EM."), privacy line ("Sent to <provider>: company, title, level name and job
    description, with the app's scale. Nothing is looked up on the web."), actions:
    - no candidate: primary "Suggest level", secondary "Set level";
    - candidate: primary "Confirm <Level>", secondary "Change";
    - confirmed, no candidate: "Change", "Suggest again";
    - busy: "Suggesting a level…" (button disabled, `aria-busy`);
    - failure: `role="alert"` message + "Try again".
    "Change"/"Set level" shows a radio group of the track's levels and "Confirm level" / "Cancel".
  - Interview process (rounds by date, done ones with ✓), Job description (pre-wrapped text),
    People, Links (external, `rel="noreferrer"`), Notes; each "Nothing yet" when empty, with an
    "Edit details" link.
- Timeline: ordered list, oldest first, each `<time>` + sentence; form "Add a note" (labelled
  input + "Add note" button); "No events yet" when empty; issues notice for bad lines.
