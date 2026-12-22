# UI: Today and the coach's pick (013)

## Today (`/today`, wireframe `today`)

- `h1` "Today"; lead "Good morning. It's Tuesday, Dec 22." (morning before 12, afternoon before
  18, else evening); line "3 active roles · next: Kestrel Health · Recruiter screen, Dec 23"
  ("No active roles yet." when none).
- No library: "Choose a library folder in Settings to keep your plan and roles." + link "Open
  Settings".
- Behind banner slot (014): nothing rendered.
- Nudges (`region` "Nudges", only when any): per unconfirmed active role "Confirm <Company>'s
  level so practice grades at the right bar." + link "Confirm level" (name "Confirm level:
  <Company>") to `/roles/<slug>`.
- Coach's pick card (`region` "Coach's pick"):
  - no plan: "No plan yet. Your coach picks what to practice once you have one." + primary link
    "Get started" (`/plan/start`).
  - pick: tag "for <Company>" or "Foundation", "also counts toward <names>", badge "From your
    plan" when it is a plan item; `h2` title; facts "Mock · 30 min"; reasons `ul`; primary link
    "Start" (name "Start: <title>") to `/practice?<prefill>`; button "Not today" (name "Not today:
    <title>"); link "See all options" (`/practice?tab=all`); hint "Reasons by the coach
    (<Provider> · <model> · <effort>) from these facts only." (coach wording) or nothing.
  - pending: status (`role="status"`) "Your coach is writing today's reasons…".
  - template after failure: note (`.hint`) "The coach couldn't word today's reasons, so these are
    the plain ones." + button "Try again".
  - none left: "Nothing left to practice from your plan this week." (or, after Not today, "No more
    picks today.") + link "See all options".
- This week (`region` "This week"): "Week 2 · 2 of 5 done", capacity "4.5 h planned / 5 h
  available"; list of today's items (layer tag, title, "✓ Done"/"Skipped"/kind · minutes);
  "Nothing planned for today." when none; plan ended: "This plan ended on <Mon D>." + link "Revise
  plan"; link "Open plan".
- Coming up (`region` "Coming up"): `ul` of "Dec 23 · Kestrel Health · Recruiter screen" + title
  tag + `ReadinessLabel` (when any); "Nothing in the next 14 days." when none.
- Last session (`region` "Last session"): "Behavioral · Dec 18 · Lean hire" + link "Open report"
  (`/feedback/<id>`); not graded: "… · Not graded yet" + link "Get feedback"; none: "No sessions
  yet."
- Inbox (`region` "Inbox"): "2 new in your inbox" / "Nothing new in your inbox." + link "Open
  inbox".
- Readiness by role (`region` "Readiness by role", plan only): per layer `h3` name + 012's
  readiness rows; "No readiness targets in this plan." when none.

## Practice (`/practice`, wireframe `setup`)

- Tabs "Coach's pick" and "All options"; initial tab per research R7 ("Loading…" while the picks
  load when no prefill decides).
- Coach's pick tab: no library or no plan: "Your coach picks once you have a prep plan." + link
  "Get started"; else up to three cards (`ul` labelled "Recommendations"): tag "Recommended" on the
  first, "From your plan" when a plan item, title, facts, "Why: <reason>" lines, link "Start"
  (name "Start: <title>"; primary on the first only); the same pending status and failure note as
  Today; row "Not what you want?" + button "See all options" (sets the address to the top pick's
  prefill and selects All options).

## Roles board

- Above the board when a plan exists: line "Foundation readiness" + `ReadinessLabel` (weakest of
  the foundation's rows) + link "Open plan".
- Each card of a role in the plan: `ReadinessLabel` (weakest of its rows).
