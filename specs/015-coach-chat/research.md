# Research: Coach chat

## R1. Streaming conversation per conversation file

- Decision: one `forJob('coach').openConversation({ promptId: 'coach/<mode>', system })` per open
  conversation, kept in memory by id; `system` = rendered `coach/system` + the mode file. After
  a restart, a Stop, a failure or on resume, a new conversation is opened and its first message
  carries the transcript (`coach/resume`).
- Rationale: 005's streaming session gives text pieces as they arrive (architecture "Live
  interviewer and coach turns"); keying the fake script by `coach/<mode>` lets each mode be
  scripted on its own.
- Alternatives: a one-shot `complete` per turn (no streaming); one process for all conversations
  (mixes contexts).

## R2. Context sections and budget (D-225)

- Decision: the context is a list of sections, each with a fixed character budget; the total
  can never exceed 24,000 characters (about 6,000 tokens):

  | Section | Budget | Content (newest first; what does not fit is counted as left out) |
  |---|---|---|
  | Subject | 9,000 | Debrief: session type, level, role/round, date, transcript, report (signal, summary, dimension scores and comments, per-question comments and gaps, next steps). Prep: question title, text, follow-ups, signals; your answers from up to 3 newest attempts with their score and comment |
  | Plan | 6,000 | Today, plan start/end, weekly time, rules, schedule state and reasons, layers with next rounds, each week from the current one (and missed items from earlier weeks): items with id, title, layer, kind, minutes, day, state; readiness labels. Check-in adds the catch-up options' summaries |
  | Roles | 4,000 | per chosen role: company, title, level, stage, dated rounds, confirmed themes, job description up to 800 characters |
  | Sessions | 3,000 | newest 10 sessions: date, type, role/round, mean score, weakest dimensions |
  | Inbox | 2,000 | newest 5 items: title, received, status, extraction summary, text up to 200 characters |

  Each section renders lines; lines are added until the next would pass the budget; the rest are
  counted ("3 older sessions left out"). A single line longer than its budget is cut with "…".
- Rationale: fixed shares are simple to test and explain; newest-first keeps what matters now.
- Alternatives: token counting (needs a tokenizer per provider); one shared pool (harder to
  explain in the summary).

## R3. Proposal block and stream filter (D-226)

- Decision: the prompt asks the coach to end a reply, only when it suggests a plan change, with

  ```
  <plan-change>
  {"summary": "Lighter week 2 for Christmas", "changes": [
    {"op": "hours", "week": 2, "hours": 3},
    {"op": "drop", "item": "i7", "reason": "lowest impact"},
    {"op": "move", "item": "i9", "week": 3, "day": "tue", "reason": "after the holiday"},
    {"op": "add", "week": 3, "title": "Design mock", "kind": "mock", "minutes": 45,
     "layer": "foundation", "category": "system-design", "reason": "your weakest round"}
  ]}
  </plan-change>
  ```

  A stream filter forwards text until `<plan-change>` and holds back any tail that could be the
  start of the marker; the rest of the reply is collected. After the reply: the first block is
  parsed (`JSON.parse`, then `CoachProposalBlockSchema`: summary 1-200 chars, 1-12 changes);
  a missing end marker, bad JSON or schema failure → an `invalid` proposal with "The coach
  suggested a plan change, but it could not be read." Text after the end marker is kept as reply
  text. The saved transcript holds the visible text only; the proposal lives in front matter.
- Rationale: no tool use and no second call (D-221); a schema check makes the AI output safe.
- Alternatives: a follow-up `complete` call with a schema each turn (doubles calls); tool use
  (tools are off for every job but research).

## R4. Changes → proposal; enforcement; Apply (D-227, D-228)

- Decision (pure `plan/coach.ts`): each change is checked against the plan context:
  - `drop`/`move`: the item exists and is to do (not done or skipped); `move` week in
    [current week, last week] and different from now or with a new day.
  - `add`: week in [current, last]; layer is a plan layer; kind; minutes 5-240; category, if given,
    exists in the taxonomy; title 1-120 one line; a new id `i<max+1>`.
  - `hours`: week in [current, last]; hours in half hours from 0 to weekly hours + 20; stored as
    `extra_minutes = hours × 60 − weekly_minutes`.
  - A change that fails is left out with a warning ("Left out: “Heron values drill” is already
    done."). No usable change → invalid with the warnings as the problem.
  - Dropping a missed item of an earlier week marks it skipped (014's applyDrops rule).
  Enforcement (012's rules, applied to touched weeks only): items on a non-practice day move to
  the nearest practice day; then, for incoming items (added or moved in) only, last first, drop
  while the week has more mocks than allowed, is below the foundation floor, or is over its time;
  dropped incoming items are listed as warnings ("Not added: … (over 3 h)"); a moved item that
  does not fit stays where it was. Remaining rule breaks show as 014's week flags in the diff.
- The result is a `Proposal` (014) with `option` absent from the view; `diffOf` makes the preview;
  the basis is 014's `basisOf`. `proposalPreview` runs in the plan queue without writing.
  `applyProposal({ summary, changes, basis })` recomputes, refuses stale (409), refuses no change,
  validates the plan file, writes the plan with a new `generated` stamp and one change line
  `{ source: 'coach', summary: 'Coach: <summary> (2 dropped, 1 moved)', reason: summary, before:
  { plan }, after: { generated }, details }` through the same function as a re-plan Apply, and
  returns `{ view, changeId }`. 012's undo keeps hand-done marks for `coach` lines like re-plan.
- Proposal state on read: pending → preview recomputed against today's plan; applied → `undone`
  when the plan's What changed shows that change undone.

## R5. Conversation file (D-229)

- Decision: `coach/<YYYY-MM-DD>-<mode>-<slug>.md`, slug = first 6 words of the first message,
  lowercase ASCII, hyphens, at most 40 chars (`chat` when empty); a clash adds `-2`, `-3`. Front
  matter (snake_case) per contracts/files.md. Body: `# <title>` then per message
  `## You · <ISO>` / `## Coach · <ISO>` (`· stopped` appended when stopped), a blank line and the
  text. A text line starting with `#` is written with a leading backslash and unescaped on read.
  Parse errors name the file and the field; such files are listed with their issue.
- Rationale: readable in any editor, diffable, rebuildable (constitution IV).

## R6. Turns, Stop, failures, replay (D-230)

- The user message is appended and the file written before the provider call. The turn runs in a
  task that pushes events to a channel (006's `createChannel`); the HTTP response reads it; if
  the page goes away the turn still finishes and is saved.
- Stop: `POST …/stop` sets the turn's stop flag; the loop breaks (the provider kills its process
  when its consumer stops) and the conversation object is closed and dropped. Text so far is saved
  as a coach message marked stopped (nothing if empty); no proposal.
- Failure (`AiFailure`): partial text discarded, conversation dropped, `failure` kept in memory
  for the view; the last message stays yours; `POST …/retry` resends it.
- Replay: a new conversation's first message is `coach/resume` with the transcript (newest
  messages kept within 30,000 characters) then the context block and the message.

## R7. Fake provider scripts (D-231)

- Conversation script items may be a string, `{ fail }`, `{ text, fail }` (streams text, then
  fails) or `{ cases: [{ when, reply }] }` (reply chosen by text in the message; `reply` is any of
  the other forms). Existing scripts are unchanged.

## R8. Weekly check-in nudge (D-232)

- `checkInDue` = a plan exists and no check-in conversation was created in the last 7 days
  (by front matter `created`). Today reads it from `coach.lastCheckIn()` through the Today service.

## R9. Screens and E2E (D-233)

- `/coach` starts a new conversation (query: `mode`, `session`, `question`, `role`, `from=catch-up`
  prefills "I'm behind. Can we talk through the options?"); `/coach/:id` opens a saved one.
- E2E: `e2e/coach.spec.ts` (ask, all sources off, summary, send, file saved, reload, open from the
  list, continue, delete) runs in parallel; the debrief journey is the last test of the serial
  `e2e/plan.spec.ts` because it applies a plan change.
