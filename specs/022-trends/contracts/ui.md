# UI: Trends

## History › Trends tab (`TrendsPanel`)

Replaces the "Coming in M8" card. Loading: "Loading your trends…"; error: alert with the message.
No library: "Choose a library folder in Settings to keep your sessions." with a Settings link.

1. Card `region` "Average score by type, last 30 days" (h2):
   - list; each item: type name, decorative bar (`aria-hidden`, width mean ÷ 5), value `3.4`,
     "from 3 sessions", and the `ReadinessLabel` when the row has readiness.
   - empty: "No graded sessions in the last 30 days." + link "Start a mock interview" (/practice).
2. Card `region` "Weakest rubric items" (h2):
   - list; each item: name, value, change text ("↑ from 1.9" / "↓ from 3.1" / "flat" / none).
   - empty: "Nothing to rank yet: grade a session to see your weakest rubric items."
3. Region "Delivery" (h2, visually the three tiles of the wireframe):
   - tiles "Fillers per minute" (value, change "down from 6.8" / "up from 3.0" / "steady"),
     "Average answer length" (m:ss, "target 2–3 min"), "Speaking pace" (`152 wpm`, change).
   - null values show "—".
   - empty: "Answer out loud in Practice to see your fillers, answer length and pace here."
     with a Practice link.

Grid: two columns for the first two cards and three tiles at ≥ 720 px; one column below.

## ReadinessLabel (changed)

`readinessNumber` appends `, up from X`, `, down from X` or `, steady` when the row has a trend:
"3.4 of 5 (target 3.5) from 3 graded sessions, up from 2.9".
