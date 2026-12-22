# Data model: Story bank (019)

## Story (`packages/shared/src/stories.ts`)

| Field | Type | Rules |
|-------|------|-------|
| slug | entity id | from the file name; fixed after creation |
| title | text ≤ 120 | required |
| situation, task, action, result | text ≤ 4,000 | may be empty; at least one part or notes must be non-empty to save |
| notes | text ≤ 4,000 | body text before the first part heading |
| competencies | ids ≤ 20 | unique; unknown ids allowed (no column) |
| tracks | `em` / `ic` list | unique; empty = both |
| roles | role slugs ≤ 10 | unique |
| metrics | texts ≤ 160, ≤ 10 | trimmed, blanks dropped |
| strength | 1-5 or null | |
| lastRehearsed | YYYY-MM-DD or null | written by markRehearsed only (and hand edits) |
| source | manual / feedback / inbox / coach | default manual |
| sourceRef | text ≤ 200 or null | session id or inbox item id |
| draft | boolean | true only for inbox drafts until saved |
| created, updated | ISO date-time | set by the service |
| file | path | API only |

**StoryInput** (editor body): title, the four parts, notes, competencies, tracks, roles, metrics,
strength. Save clears `draft`. `source`/`sourceRef` are accepted only on create.

**State**: draft (inbox Apply) → saved (any editor Save). Deleted = file removed.

## Competency

`{ id, name, group: 'behavioral' | 'people-management' | 'values', companies: string[] }` — built by
`competenciesOf(taxonomy, roles)`; values from active roles only, deduplicated by id.

## Fit and coverage

- `Fit = 'strong' | 'partial'` per (story, competency) via `storyFit` (research R3).
- `CoverageColumn = { competency, count, strong, partial, state: 'covered' | 'weak' | 'gap' }`.
- `Coverage = { columns, gaps: Competency[], weak: Competency[] }` from `coverageOf(stories, competencies)`.

## Hint (`storyHint(input)`)

`{ words, target: 300, over: boolean, missing: ('situation'|'task'|'action'|'result')[], quantified: boolean }`.

## Key point and story check

- `KeyPoint = { number, label: 'Situation'|'Task'|'Action'|'Result'|'Metric', text }` via `keyPointsOf(story)`.
- Grade answer adds `storyPoints?: { number, landed: boolean, note: string ≤ 300 }[] (≤ 20)`.
- Report `story?: { slug, title, points: { label, text, landed: boolean | null, note }[] }`.

## Rehearsal

- `PracticeSetup.story?: { slug }`; session front matter `story: <slug>`; `SessionView.labels.story?`
  = the story title (or the slug when gone).
- `SessionFact.story: string | null`.
- `RehearsalStats = { count, lastScore: number | null, lastSession: string | null }` on the story view
  (finished story sessions with an answer).

## Inbox suggestion `story-candidate`

`{ kind, quote, title (≤ 120), situation|null, task|null, action|null, result|null (each ≤ 4,000), competencies (known ids, ≤ 6) }` plus the
usual state. Change line: `type: 'story-candidate'`, `role: ''`, `story: <slug>`,
`after: { slug, updated }`.

## Plan item

`story?: entity id` on `PlanItemFile` and `ItemView`.

## Picks

`PICK_SOURCES += 'story'` (base 25), `PICK_PARTS += 'stale', 'gap'`, `PickView.start: string | null`.

## Coach

`CoachSources.stories: boolean` (default false), `BUDGETS.stories = 3000`.
