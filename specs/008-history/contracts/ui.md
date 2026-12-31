# UI: History (008)

> Extended by 030: coach conversation rows, plan-week headings, the "Plan ✓" tag, "Coach chats" in Type and a Plan filter. See `specs/030-history-polish/contracts/ui.md`.

## /history (wireframe `history`) — inside the app layout

- `h1` "History"; tabs (`Tabs`, label "History views"): "Sessions" (selected) and "Trends".
  Trends panel: "Charts of your scores and delivery arrive in M8." + badge "Coming in M8".
- Status line (`role="status"`): a message passed in router state (e.g. "Deleted the session from
  Dec 9.").
- **Filters** (`form` labelled "Filter sessions"): search box "Search transcripts" + button
  "Search" (submit); selects "Type" (All types), "Subcategory" (All subcategories; the chosen
  type's), "Persona" (All personas), "Grading" (Any, Graded, Not graded, then the six signals);
  date inputs "From" and "To"; button "Clear filters" when any filter is set. Selects and dates
  update the URL at once (replace).
- Summary line: "N sessions" or "N of M sessions" when filtered.
- **Issues** (`p.notice-warning`): "Some session files could not be read:" + list "<file>:
  <field>: <message>".
- **Weeks**: per week an `h2` ("This week", "Last week", "Week of Nov 30") and a `ul`; each `li`
  holds one link (to `/history/<id>`) whose text is the date ("Wed, Dec 9"), then the facts
  "<Type> · <Level> · <Persona> · N questions · <duration or status>", then the signal tag
  ("Lean hire" / "Not graded" / "Report unreadable"). With a search, a snippet line under the
  row with `mark` around the matches.
- **Empty**: no sessions: "No sessions yet." + link "Start a mock interview" (to `/practice`); no
  library: "Choose a library folder in Settings to keep your sessions." + link "Open Settings";
  no match: "No session matches these filters." + "Clear filters" (primary).
- Loading: "Loading your sessions…"; error: `role="alert"` with the message.

## /history/:id — session page

- Back link "← History".
- `SessionFacts` (007): `h1` "<Type> mock — <Mon D>", facts list, transcript path.
- **Report card** ("Feedback"): ready → "<Signal> at <level>" + link "See feedback report"
  (primary); none and gradable → button-styled link "Grade this session" (primary; router state
  `{ grade: true }`); blocked → the reason; grading → "Grading is running." + link "See progress";
  invalid → "The report file cannot be read." + link "Open the report".
- **Transcript**: `h2` "Transcript"; per question a `section` with `h3` "Q<n> · <title>", a score
  tag "<score>/5" when graded, and a link "All attempts" (to the question page `#attempts`) when
  the question exists; inside, entries as paragraphs labelled "Interviewer:", "Interviewer
  (follow-up):", "You:"; then "Closing" when present. No entries: "Nothing was said in this
  session."
- **Scratchpad**: `h2` "Scratchpad"; `pre`-wrapped text, or "Your scratchpad was empty."
- **Delete**: ghost button "Delete session" → inline confirm (`role="group"` labelled "Confirm
  delete"): "Delete this session? Its transcript, notes and report are removed from your
  library." with "Delete session" (danger) and "Cancel". Success → `/history` with status
  "Deleted the session from <Mon D>."; refusal → `role="alert"` message.
- Not found: `h1` "Session not found", message, link "Back to History".

## Question detail (wireframe `question`, note 5) — "Your attempts" card

- Full-width `section#attempts` with `h2` "Your attempts" after the card grid.
- Loading: "Loading your attempts…"; none: "Not practiced yet." + link "Practice it now"
  when it can be practiced.
- List (`ul` labelled "Attempts", newest first): each `li`: checkbox "Compare <date>" , link
  "<Wed, Dec 9> · <Persona> · <Level>" to `/history/<session>`, signal tag, "<score>/5" when graded, link
  "Report" (to `/feedback/<session>`) when graded; highlights list (`ul` labelled "Highlights"):
  "<Kind>: "<quote>"" + note.
- Hint when ≥ 2 attempts: "Select two attempts to compare them side by side."; once two are
  checked the other checkboxes are disabled.
- **Comparison** (`section` labelled "Comparison"): two columns, older first (stacked under
  640 px); each: `h3` "<date> · <persona>", signal, "<score>/5", the entries ("Interviewer:" /
  "You:"), "Coach" comment, "Strengths" and "Gaps" lists (or "Not graded").

## Navigation

- History leaves the placeholder list (`milestone: null`); `/history/:id` highlights History.
