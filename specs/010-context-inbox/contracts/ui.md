# UI contract: Context inbox (010)

| Route | Screen | h1 | Primary action |
|-------|--------|----|----------------|
| `/inbox` | Inbox | Inbox | Add (empty) → Extract suggestions / Apply on the first waiting item |
| `/question-bank/import` | Import questions | Import questions | Read files or Find questions |
| `/question-bank/import?inbox=<id>&suggestion=<sid>` | Import questions (review step) | Import questions | Import N questions |

Accessible names used by tests and screen readers:

- Inbox lead: "Drop anything. The coach sorts it out."
- Add panel: region "Add to inbox"; drop zone region "Drop files here" ("Drop .txt, .md, .eml or
  .pdf files"); file input "Choose files"; textarea "Paste text"; button "Add"; text "Watch
  folder: <path>"; privacy text "Extract sends an item's text to <Provider> (<model>, <effort>
  effort). Nothing is sent until you press Extract."
- Problems: region "Inbox problems" listing file: field: message.
- Region "Needs your OK" with one article per item, named by the item title. In each: "<Source>
  · <date>"; select "About" (options "No role" and "<Company> · <Title>"); buttons "Extract
  suggestions" / "Extract again" (inline confirm "Replace pending suggestions?" with
  "Extract again" and "Cancel") / "Try again"; summary text; "N suggestions were left out
  because their quotes are not in the text."; list "Suggestions" with one item per suggestion:
  sentence (e.g. "Move to Screening", "Add contact: Dana Ruiz (Recruiter)", "Add round: Phone
  screen, Jan 6", "Set their level name: L6", "Add note: …", "New role: Kestrel Health · Staff
  Software Engineer · L6 (IC)", "3 interview questions"), quote in a blockquote, buttons "Apply"
  ("Create role" for new-role, "Review 3 questions" link for questions), "Edit", "Dismiss";
  applied: "Applied" + "Undo"; dismissed: "Dismissed" + "Restore"; imported: "Imported" + link
  "View collection". Role-dependent suggestions without a role: hint "Create the role or pick
  one first" and Apply disabled. Button "Dismiss item"; details "Show text".
- Edit: a form inside the suggestion with the kind's labelled fields (Company, Title, Track,
  Their level name, Stage, Round, Date, Name, Relation, Email, Note) and "Apply" / "Create
  role" and "Cancel"; field errors under fields.
- Region "Done": list of items with status "Processed"/"Dismissed" and "Restore" for dismissed.
- Region "Recent changes": list with summary, item title, time, and "Undo" (or "Undone").
- One `role="status"` region for feedback ("Added …", "Applied: …", "Undid: …", errors).
- No library: text "Choose a library folder in Settings to use the inbox." and link "Settings".

Import (004) additions: under "Choose files", heading "Or paste text" with textarea "Paste text",
the privacy line naming the extraction provider and model, and button "Find questions" (disabled
when empty). Review summary for pasted text: "Found N questions in pasted text." plus "N were
left out because their quotes are not in the text." when any. From the inbox: the step opens at
"2 · Review"; Back returns to the Inbox; after import the done step adds "Back to inbox".

Role timeline (009): events with `via` read "<sentence> · from the inbox: <title>"; `applied`
shows its text; `undone` shows its text.
