# UI: Prep plan (012)

## Getting started (`/plan/start`, wireframe `plan-intake`)

- `h1` "Let's build your prep plan"; back link "← Prep plan" when a plan exists.
- Step list (`ol` labelled "Steps", current item `aria-current="step"`): "1 · Direction",
  "2 · About you", "3 · Self-check", "4 · Your plan". Each step is a `form` labelled by its name.
- **Direction**: fieldset "Where you're headed" (checkboxes "Engineering manager", "Individual
  contributor"); per chosen track a fieldset "Target level, <Track>" (radios of the track's
  levels); fieldset "How long" (radios "For a number of weeks" + number input "Weeks" 1-12,
  "Until a date" + date input "Until"); fieldset "Roles you're pursuing" (optional; checkbox per
  active role "<Company> · <Title>" with its next round "· Onsite Jan 14"); none: "No active
  roles. With no roles you get the foundation plan." + link "Add a role" (`/roles/new`); hint
  "Each role you add gets its own overlay."
- **About you**: select "Your level today" (optional, both tracks), input "Current role",
  number input "Hours a week" (step 0.5), fieldset "Days you can practice" (checkboxes Mon-Sun),
  textarea "Résumé or career notes" (optional), privacy line "Sent to the planner (<Provider> ·
  <model> · <effort>): these answers, the included roles' details and themes, and your recent
  scores."
- **Self-check**: per taxonomy category a fieldset "<Category>" with radios 1-5 and "Skip"; hint
  "A starting guess. Graded sessions replace it."
- **Your plan**: summary of choices, primary "Build my plan" (busy: "Building your plan… this
  can take a few minutes.", `aria-busy`), then the draft: `h2` "Draft plan · foundation + N role
  overlays · 5 h a week", list "Foundation — <summary>", "<Company> — <summary>", trimmed note
  "<n> items were left out to fit your time." when any, primary link "Open my plan" (`/plan`).
  With an existing plan the button is "Rebuild my plan" and the hint says "Your current plan is
  replaced; undo it from What changed."
- Buttons "Next" (primary) and "Back"; step errors in `role="alert"` listing each problem; the
  invalid field gets `aria-invalid`. Failure: `role="alert"` with the message + "Try again".
- No library: "Choose a library folder in Settings to keep your plan." + link "Open Settings".
- Saved intake with roles no longer active: note "Left out roles that are closed or archived."

## Prep plan (`/plan`, wireframe `plan`)

- No plan: `h1` "Prep plan", "No plan yet. Tell the coach where you're headed and how much time
  you have." + primary link "Get started" (`/plan/start`). Invalid plan file: `notice-warning`
  "<file>: <field>: <message>" + link "Get started".
- Header: `h1` "Prep plan", subtitle "Foundation + 2 role overlays · 5 h a week", link "Revise
  plan" (`/plan/start`); primary link "Start: <title>" for the first to-do item with a practice
  link in the current week; "This plan ended on <Mon D>." when ended.
- Coach note (`.msg.coach`): "<b>Coach, Dec 19:</b> <text>".
- Layer cards (`ul` labelled "Layers"): name (+ title), summary, "Onsite (5 rounds) · Jan 14" or
  "No date yet", "~40% of time", role state note ("This role is closed.", "Role not found.").
  Line "Not in this plan: Ferrous Pay, Larkspur Systems." when active roles are left out.
- Show filter (`group` labelled "Show"): toggle buttons (`aria-pressed`) "All", "Foundation",
  each role name; `?layer=<id>`.
- Weeks: per week a `section` labelled "Week <n>" with `h2` "Week 1" + "Dec 21–27" (+ tag "This
  week"), theme, capacity line "4.5 h planned / 5 h available" with a bar (`role="img"` labelled
  the same text), flags (`notice-warning`: "Over by 30 min.", "3 mocks planned; the rules allow
  2.", "Foundation is 15% of this week; the rules keep 25%.") + "Fitting a week to your time
  arrives with re-planning later in M4." Items in a `ul`; empty: "Nothing for this layer this
  week."
- Item (`li`): layer tag, "also counts: <names>", title (with question title when different),
  facts "<Kind> · 45 min · Sat", reason (`.hint`), condition "If: <text>"; state: to-do → link
  "Practice" (accessible name "Practice: <title>") when it has a question or category, buttons
  "Done" and "Skip" (names "Mark done: <title>", "Skip: <title>"); done → "✓ Done" (+ link
  "session" to `/history/<id>` when done by a session), button "Not done" (hand only); skipped →
  "Skipped" + button "Restore".
- Readiness card (`region` "Readiness"): per layer `h3` name, list rows "<Round or 'Overall'> ·
  <Category>" + `ReadinessLabel`. Empty: "No readiness targets in this plan."
- What changed (`region` "What changed"): `ul`, each "Dec 19 · <summary>" + source tag
  ("Built", "Revised", "Rules", "Auto-adjust", "Inbox"), details lines, button "Undo" (name
  "Undo: <summary>") or "Undone Dec 20"; status line after an undo; errors `role="alert"`.
  Issues: "Some change lines could not be read: …".
- Rules (`region` "Plan rules"): list "Practice days: Mon, Wed, Thu, Sat", "At most 3 mocks a
  week", "Foundation keeps at least 25% of each week", "Nearest hard date gets time first",
  "Shared items count once for every role"; button "Edit rules" → form "Edit rules": checkboxes
  Mon-Sun, number "Max mocks a week", number "Foundation floor (%)", primary "Save rules",
  "Cancel"; errors `role="alert"`.

## `ReadinessLabel` (ui)

A button (`aria-expanded`) whose text is the label ("On track"), `title` = number text; pressing
it shows the number text in a following `span` (and hides it again).

## Role page, Prep tab

The readiness placeholder becomes a card (`region` "Readiness and plan"): no plan → "No prep
plan yet." + link "Get started"; role not in plan → "<Company> is not in your plan." + link
"Revise plan"; else readiness rows for the role (round · category + `ReadinessLabel`), then "In
your plan this week and next" list of the role's items (title, "<Kind> · 45 min", state, link
"Practice" for to-do items with a question or category), and
link "Open the plan for <Company>" (`/plan?layer=<slug>`).

## Practice

`?type=<category>` preselects the type; with `?question=` or `?type=` in the address, the round's
type hint no longer replaces that type or question on first load.
