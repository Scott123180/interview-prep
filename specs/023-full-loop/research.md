# Research: Full loop

## R1. A loop is a chain of ordinary sessions

- **Decision**: Each round is a 006 session created by `practice.create` with its own type, persona,
  questions, file, feedback and History row. The setup and the session front matter carry
  `loop: { id, round, of }`. No change to the live session or the round seam (D-348).
- **Rationale**: Every existing screen and rule (live layouts, voice, grading with the type's
  rubric, History, readiness, Trends, plan progress, the role timeline) keeps working per round.
- **Alternatives**: one session with several rounds inside (a new engine; every consumer of
  sessions would need a multi-type session); a separate loop transcript (duplicates sessions).

## R2. A role's loop from its rounds

- **Decision**: `roleLoopRounds(rounds, ctx)` takes 011's `upcomingRounds` and for each round
  takes `roundType` (available types only) and `roundPersona` among the personas allowed for the
  role (`personasFor`), else the role's research persona, else the general default. A round with
  no type is `type: null` ("Left out"). At most 8 rounds; the rest are counted (`extra`).
- **Rationale**: Same rules as "Practice this round" (D-153, D-163, D-291), so a round looks the
  same either way.
- **Alternatives**: every round of the role including done ones (not what is ahead); AI-inferred
  types (spends AI time; names already work).

## R3. The standard loop as scale data

- **Decision**: `TrackDefinitionSchema` gains `loop?: { name, type, persona? }[]` (1 to 8). The
  built-in scale seeds EM and IC loops (D-378). `standardLoopRounds(loop, ctx)` maps each to a
  round; a type that is not an available category becomes "Left out", a persona that is not an
  interviewer becomes the general default. Unknown references are not load errors (the scale loads
  before the taxonomy is checked against it; handling them at use keeps loading simple).
- **Rationale**: Content is data; loops differ by track.
- **Alternatives**: a new `loops.yaml` content type (a new loader and merge rule for one list);
  code constants (not editable).

## R4. Check every round before anything starts

- **Decision**: `practice.check(setup)` runs the exact preparation of `create` (resolve the type,
  level and persona, the role, the questions, the coding problem) and returns nothing. The loop
  service checks each round in order and turns the first refusal into 422 `validation_failed` with
  field `rounds` and the message `Round N (<name>): <reason>`. Only then is the file written and
  round 1 created; if creating round 1 still fails, the file is removed (SC-004).
- **Rationale**: One preparation path, so the check can never disagree with the start.
- **Alternatives**: start round 1 and discover later rounds fail mid-loop.

## R5. The role round link

- **Decision**: A round of a role loop runs with `role: { slug, round: name }` when the role still
  has a round with that name, else with `role: { slug }` (the standard-loop fallback, or a round
  renamed since). Each round's pushback is its interviewer's default pushback (D-380). Length is
  `roundLength(type, length)` (a question count becomes the base minutes for design and coding).
- **Rationale**: The round name is what feeds readiness by round (D-181); a renamed round should
  not block the rest of the day.

## R6. The debrief rule

- **Decision** (D-377): signals ordered strong-no (0) to strong-hire (5); overall = the lower
  median; when any round is strong-no, overall is at most lean-no. Strongest and weakest = highest
  and lowest round score (the report's mean, 1 decimal), ties to the earlier round; rounds without
  a score are skipped. The debrief exists only when every round has a session with a report.

## R7. Grading the loop in turn

- **Decision**: The loop page calls 007's `POST /api/sessions/:id/feedback` stream for each ended,
  ungraded round in round order, one at a time, then reloads the loop view. A failure (a `failure`
  event or a refused request) stops and shows the message and Try again, which resumes from the
  first still-ungraded round.
- **Rationale**: Reuses 007's single-flight grading and progress events; no new server path. One
  grader call at a time keeps CLI usage predictable.

## R8. Ending a loop round

- **Decision**: For a session with `setup.loop`, End (after confirming) stays on the live screen;
  the ended view shows `LoopEnding`, which reads `GET /api/loops/:id`: "Round N of M done" with
  "Start round N+1: <name>" (`POST /api/loops/:id/next`, then navigate to the new live session),
  links "Loop overview" and "See this round's feedback" (grades on arrival, D-098). After the last
  round: "Loop complete" with "See the loop report".

## R9. Round status and deleted sessions

- **Decision**: A round's status comes from `history.facts()` by session id: `active`,
  `completed`, `ended-early`, `interrupted`. A session id with no valid fact (deleted folder,
  unreadable file) counts as not started, so the round can run again; starting it replaces the
  id. `next` = the first round without a (valid) session; refused 409 `round_running` while a round
  is active and 409 `loop_finished` when none remains. Writes to one loop file go through one queue.

## R10. Loop ids and file

- **Decision**: `loops/<YYYY-MM-DD>-<role slug or track>-loop[-n].yaml`, reserved with an exclusive
  create so two loops never share an id. Readable YAML in snake_case like `role.yaml`.

## R11. Web placement

- **Decision**: The loop page is `/loops/:id` inside the app layout (Practice stays highlighted is
  not needed; the page has its own title). The form keeps one `PracticeSetup` state with
  `type: 'full-loop'` plus a round list state; the loop request is built from both.

## R12. E2E

- **Decision**: One journey: a General loop at an EM level whose rounds are reduced to two typed
  open-ended/behavioral rounds by leaving rounds out (design and coding live screens are covered by
  020 and 021), finish round 1 through the panel, finish round 2, open the loop report, grade the
  loop with the fake provider and see the debrief; History shows the label. Detail goes to unit
  tests.
