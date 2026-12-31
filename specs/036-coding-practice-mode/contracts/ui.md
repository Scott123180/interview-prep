# UI contract (036)

Routes: `/live/:id` (round, reworked), `/solo/:questionId` (focus mode, solo), `/history/solo/:id`
(read-only attempt), `/practice?tab=solve[&pattern=<sub>]`.

Accessible names used by tests:
- Regions: "Problem", "Code", "Test results", "Interviewer" (round only).
- Separators: "Resize problem and code", "Resize code and test results".
- Tab lists: "Problem pane" (Problem, Hints, Transcript | Attempts), "Console" (Tests, Output, Result),
  narrow "Round areas" / "Solve areas".
- Round header: group "Phases" (buttons) or combobox "Phase" (narrow); buttons "Keyboard shortcuts",
  "Pause", "End interview".
- Solo header: link "← Problems", group "Timer" (radios Off, Stopwatch, countdown "25:00"),
  buttons "Show approach", "Keyboard shortcuts", "Next problem".
- Editor toolbar: combobox "Language", buttons "Reset to starter", "Run tests", "Submit".
- Solve problems: searchbox "Search problems", groups "Pattern", "Difficulty", "Status", checkbox
  "Only my level (…)", combobox "Solve in", "Timer", button "Start next problem", table "Problems".
- Result: heading Solved / Not yet; buttons "Review my solution", "Show reference solution (Python)",
  "Next problem", "Solve again in another language", "All hints".
