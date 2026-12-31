# Data model: 036

## Solo attempt file (`sessions/<id>/session.md`)

Id: `<local date>-solo-<question id>[-n]` (the store's allocation with type `solo`, persona = question id).

Front matter (snake_case), the 006 schema with interview fields optional when `solo` is present:

| Field | Value |
|---|---|
| id, started | as 006 |
| status | `active` (open, not solved) or `completed` (solved) |
| type | `solo-coding` |
| level | the level filter's level, else the plan's target level, else the scale's first IC level |
| source | `{ kind: question, question: <id> }` |
| questions | `[<id>]` |
| solo | the block below |

`solo:`

| Key | Type | Rule |
|---|---|---|
| language | Language | current language |
| timer | `off` \| `stopwatch` \| `countdown` | display choice |
| time_ms | int ≥ 0 | max of the page's clock values |
| runs | int ≥ 0 | runs and submits |
| submits | int ≥ 0 | submits |
| last_run | RunRecord? | 021 shape |
| solved | `{ at_ms, language, first_submit: bool, hidden_passed, hidden_total, passed, total }`? | the first Submit that passed every test |
| hints | `[{ rung, at_ms, text }]` | prepared ladder, in order |
| approach_at_ms | int? | Show approach pressed |
| reference_at_ms | int? | reference shown |
| review | `{ at, provider, model, effort, summary, verdict, complexity: { time, space, matches, note }, comments: [{ line, text }] }`? | latest review |

Body: `# Solo coding · <title>\n` (readable, no transcript sections). Code: `solution.<ext>`.

Status transitions: (none) → `active` on create (first edit or run) → `completed` at the first
Submit that passes every example and hidden test. `completed` never goes back.

Derived result: `solved-with-help` when solved and `reference_at_ms < solved.at_ms`; `solved`;
`not-solved`.

## SessionFact.solo (history)

`{ question, language, solved: bool, withHelp: bool, solveMs: number | null, timeMs, hints, firstSubmit: bool, submitted: bool }`;
`answered` = solved; `status` = `completed` when solved, else `ended-early`.

## Problem status (shared, pure)

From the facts of one problem: `solved` if any solved; `attempted` if any attempt; else `new`.
Last attempt = newest attempt (day, language). Best = the solved attempt with the smallest
`solveMs` (time and hints).

## Workspace sizes (browser)

`localStorage['interview-prep.workspace.<round|solo>'] = { left: 25..60, console: 15..70 }`,
clamped on read. Solve problems prefs: `interview-prep.solo.prefs = { language, timer }`.
Filters: module memory while the app is open.
