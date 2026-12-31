# UI: History polish (030)

## /history Sessions tab (changes to 008's contract)

- **Filters**: the Type select ends with "Coach chats" when the library has coach conversations. Choosing it clears and hides Subcategory, Persona, Role and Grading. A **Plan** select (only when the answer has a plan) after Grading: "Any", "Counted for the plan", "Plan week 1" … "Plan week N". It updates the address at once (`plan=counted` / `plan=2`).
- **Summary line**: "N sessions · M coach chats"; filtered: "n of N sessions · m of M coach chats"; the coach part is left out when M is 0 or the filters exclude chats; the session part is left out when Type is "Coach chats".
- **Week headings** (`h2`, section label): inside the plan "<calendar heading> · plan week N" (e.g. "This week · plan week 1"); otherwise 008's headings.
- **Session row**: as 008, plus a tag "Plan ✓" (`title` and visually hidden text "Counted for the plan: <titles joined by ', '>") when `planItems` is non-empty.
- **Coach row** (`li.history-row.history-chat`): link (to `/coach/<id>`) with the date ("Wed, Dec 9"), facts "Coach · <mode name> · <title> · N message(s)", tag "Plan changed" when `planChanges` is non-empty, then a line "<summaries joined by '; '>" with a link "See plan" (to `/plan`); the snippet when searching.
- **Empty**: no sessions and no chats: 008's "No sessions yet."; no match: 008's "No session matches these filters." + "Clear filters".
