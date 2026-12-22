# Research: Story bank (019)

## R1 Where stories are indexed

- **Decision**: a `stories/` server module with a stat-checked index (list `stories/*.md`, stat each,
  re-read changed files), like roles (D-125) and history (D-109), not the 002 content snapshot.
- **Rationale**: stories are user data that the app writes often (save, last rehearsed, inbox
  drafts); the per-request stat check shows hand edits without a watcher and keeps 002's snapshot
  for built-in plus library content. No built-in stories exist (D-303), so no merge is needed.
- **Alternatives**: adding stories to the 002 snapshot (watcher debounce makes a just-saved story
  invisible for a moment; needs merge rules for nothing).

## R2 File format

- **Decision**: front matter (snake_case) + body sections `## Situation|Task|Action|Result`
  (case-insensitive heading match on read; text before the first one = `notes`). Unknown front
  matter keys are kept on save (the old front matter is merged under the new fields), as D-047 does
  for questions.
- **Rationale**: readable files (D-302); keeping extra keys protects hand-added fields.

## R3 Fit and coverage

- **Decision** (D-305): `storyFit(story, id)` = null if not tagged; strong if all four parts are
  non-blank, quantified (any metric, or a digit in Result), not draft, strength null or ≥ 3; else
  partial. Column state: covered (≥1 strong), weak (only partial), gap (none). Count = tagged stories.
- **Competency ids**: subcategory ids; a value's id is `competencyId(name)` (lowercase, accents
  stripped, non-alphanumerics to `-`). A value whose id equals a subcategory id joins that column
  (label unchanged, companies added). Values come from active roles (not archived, stage not
  closed/rejected per `isActive` already used by coach), deduplicated by id, in role slug order.
- **Track filter**: IC hides people-management columns (taxonomy category `people-management`).

## R4 Prefill from feedback (D-304)

- Labels matched by the first word, lowercased: situation/context/background → situation;
  task/goal/challenge/problem → task; action/actions/approach/what → action;
  result/results/outcome/impact/learning/lesson → result. Two points with the same part are joined
  with a blank line. Unmatched points go to Action as `Label: text`. No outline points: the person's
  answers to that question, joined, go to Situation.
- Title = question title; competencies = the question's subcategory when it is a behavioral or
  people-management subcategory (else empty); tracks = the session level's track; roles = the
  session's role; source `feedback`, source_ref the session id. Metrics: none.

## R5 Rehearsal (D-307)

- **Decision**: rehearsal = a 006 session with `setup.story = { slug }`, one question, feedback at
  end, typing unless the request says otherwise; graded by 007 with the story in context. No new
  session type, no new AI job.
- **Question**: for each story competency that is a behavioral or people-management subcategory, in
  story order: questions of that subcategory (types without a live screen excluded), never practiced
  first, then by id; first hit. Else the first behavioral question by the same order. A story whose
  competency had no question reports `fallback: true` so the page says "No question for <competency>
  yet; using a behavioral question."
- **Level**: Practice's default level (`senior_em` preferred), but on the story's track when it has
  exactly one track: the first level of that track whose id is `senior_em` or `senior`, else the
  track's middle level. **Persona**: `hiring-manager` when it exists, else the first general
  interviewer persona; pushback from the persona.
- **Role**: none (D-308): a story may suit several roles; role context would need a round and an
  active role, and values grading would change the rubric. Kept simple.
- **Last rehearsed**: practice's `onEnded` → `stories.markRehearsed(slug, day)` when the transcript
  has an answer; errors logged, never fail the session.
- **Key points**: numbered from 1: each non-blank STAR part (label = part name, text cut to 300
  characters) then each metric (label "Metric"). The grader returns `storyPoints: [{ number, landed,
  note }]`; numbers outside 1..N are dropped; missing ones become `landed: null, note: "not judged"`.
  A story rehearsal grade without `storyPoints` is still valid (all not judged).
- **Length**: words of the person's answers to question 1 against 300 (150 wpm × 2 min); for voice
  answers, the delivery entries' seconds summed against 120 s.

## R6 Inbox story candidates

- Kind `story-candidate`: `title`, `situation`, `task`, `action`, `result` (each nullable text ≤ 4,000),
  `competencies` (ids from the given list, ≤ 6). `checkAnswer` keeps known competency ids only.
- The request gains a `competencies` variable (id: name lines). The system prompt says: only for
  personal documents about the candidate's own work (reviews, résumés, notes); use the person's own
  words; leave a part null when the text does not support it.
- Apply: `stories.createDraft(input, { sourceRef: item.id })` → `{ slug, updated }`; change line
  `{ type: 'story-candidate', role: '', story: slug, summary: 'Draft story: <title>', before: null, after: { slug, updated } }`.
  Undo: `stories.removeDraft(slug, updated)`: file missing → ok; `updated` differs → 409
  `changed_since`; else delete. The change line `role` becomes optional (empty for stories).
- Shown in What changed (plan) like other inbox changes with no role name.

## R7 Picks (013 formula extension)

- Source `story`, base 25 (below plan 50, round 40, dimension 30, above question 20).
- Stale candidate: the story (not draft) never rehearsed, else the one rehearsed longest ago, only if
  never or ≥ 14 days; part `stale` = 10 when never, else min(10, floor((days − 14) / 3) + 5).
  Type = the category of its first competency, for the variety part. Start → `/story-bank/<slug>`.
- Gap candidate: the first gap competency in matrix order (base competencies first); part `gap` = 8.
  Start → `/story-bank/new?competency=<id>`. Kind `story`, minutes 15/30.
- `practice` holds `{ story: slug }` or `{ competency: id }` so the merge key stays unique; the
  picks basis hash includes the story ids, last rehearsed and coverage gaps so the cache refreshes.

## R8 Coach

- `CoachSources.stories: boolean` (default false when absent in files); defaults: ask and check-in
  on, debrief and prep off. Section "Story bank", budget 3,000 characters (total 27,000; D-225
  amended in D-309), units: one per story, newest rehearsed first: title, competencies, each part
  cut to 200 characters, metrics, last rehearsed, Draft.

## R9 Plan items

- `story` (optional entity id) on plan items, passed through view and enforcement untouched. Story
  items link to `/story-bank/<story>` when set (label "Rehearse"), else `/story-bank` ("Story bank").
  The planner and coach prompts are not changed (D-310): they do not know story slugs yet.
