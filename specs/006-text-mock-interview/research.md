# Research: Typed mock interview (006)

## R1. Server to browser streaming: fetch streaming with NDJSON, not SSE

- **Decision**: `POST /api/sessions/:id/turns` answers with `application/x-ndjson`: one JSON
  event per line (`text`, then `done` or `failure`). The browser reads `response.body` with a
  `TextDecoderStream` and splits lines. Hono's `stream()` helper writes the lines.
- **Rationale**: a turn is started by posting the answer; `EventSource` is GET-only, so SSE would
  need a second request per turn (post, then subscribe) and a server-side buffer between them.
  Fetch streaming is one request, works through Vite's proxy, and tests read the body in-process
  with `app.request`.
- **Alternatives**: SSE (two requests, reconnection semantics we do not need), WebSocket (new
  dependency, a protocol for a strictly request/reply exchange).

## R2. A turn outlives its HTTP request

- **Decision**: the live session runs each interviewer turn as a server-side task that consumes
  the provider stream to the end and saves the result; the HTTP response subscribes to the task's
  events through a small queue. If the browser goes away (reload, closed tab), the task still
  finishes and the turn is saved; a reloaded page sees `busy: true` and re-reads the session once
  a second until the turn is done.
- **Rationale**: FR-024 and SC-003; abandoning the iterator would also break 005's conversation
  ("a reply was abandoned").

## R3. Who decides follow-ups and the next question (D-075)

- **Decision**: the app. After each answer it renders `prompts/interviewer/answer.md` with the
  answer and one step instruction file (`step-follow-up-or-next`, `step-next`,
  `step-follow-up-or-close`, `step-close`). The step follows a pure rule: a follow-up is allowed
  while fewer than 2 were asked on the question; a next question exists while asked < planned and
  time is not up. The interviewer starts its reply with `[[FOLLOW_UP]]`, `[[NEXT]]` or `[[END]]`.
  A streaming marker filter holds back the first characters until it knows whether they are a
  marker (at most 16 characters or the first `]]`), strips it, and passes the rest through. The
  turn's kind is the marker when the step allows it, else the step's default (next question if the
  step offers one, else closing).
- **Rationale**: deterministic counting and a hard follow-up cap, one round trip per turn, and
  the fake provider can script every path.
- **Alternatives**: a structured one-shot call per turn (no streaming, slower); letting the model
  track questions alone (no cap, question count unknowable); a second "classify" call (doubles
  latency, adds an AI job).

## R4. Retry after a failure (FR-022)

- **Decision**: 005's conversation is unusable after any failure ("broken"). On failure the live
  session closes it and keeps the pending message. Try again opens a new conversation (same
  system prompt) and sends the pending message directly when no interviewer turn has completed
  yet, otherwise `prompts/interviewer/resume.md` with the transcript so far (plain text) and the
  pending message. The person's answer was saved before the first attempt and is not added again.
- **Rationale**: the new CLI process has no memory of the old one; the transcript restores it.

## R5. Session file and transcript format

- **Decision**: `session.md` = YAML front matter (snake_case, D-031) + a Markdown transcript:
  `# <Type> mock interview`, then `## Question N · <title>` sections and a `## Closing` section;
  each message is a paragraph starting `**Interviewer:**`, `**Interviewer (follow-up):**` or
  `**You:**`. Every line of a message that starts with `\`, `#` or `**` gets one leading `\`
  (removed on reading), so typed text can never be mistaken for a heading or a speaker. The parser
  reads it back exactly (round-trip tests). Written with `yaml`'s stringify (ISO times stay
  strings under the core schema) and 003's atomic write (temp file + rename), serialized per
  session.
- **Rationale**: readable in any editor, diffable, and parseable by 007/008 without a second copy
  in JSON. The wireframe README's `transcript.json` is superseded by the architecture's
  `session.md` (already decided there).
- **Folder**: `sessions/<YYYY-MM-DD>-<type>-<persona>`, `-2`, `-3`… when taken; the folder name
  is the session id. Local date of the start.

## R6. Question selection (FR-005)

- **Decision**: candidates by source — category: `listQuestions({category: type, subcategory?,
  level})`; random: `listQuestions({category: type, level})`; collection: the collection's
  questions (smart "Never practiced" through 003's `smartFilter`) restricted to the type's
  category, no level filter (hand-picked); question: that one question (its category must be the
  type). Order: shuffle with an injected random source, then stable-sort never-practiced first
  (003's `practicedQuestionIds`). Take the planned count.
- **Rationale**: matches the wireframe's "never practiced first" hint; injected randomness keeps
  tests deterministic.

## R7. STAR cue phrases (D-077)

- **Decision**: a pure web function `answerShape(text)` → `{situation, task, action, result}`,
  each true when any cue phrase (case-insensitive, word-start match) appears. Cues: situation
  ("situation", "at the time", "context", "background", "we were", "back when", "the team was");
  task ("my goal", "my task", "i needed to", "i had to", "responsible for", "my job was", "the
  goal was", "objective"); action ("i decided", "i started", "i set up", "i met", "i proposed",
  "i worked", "i led", "i built", "i talked", "i asked", "so i", "first i", "then i"); result
  ("as a result", "in the end", "the result", "outcome", "we shipped", "we reduced", "we
  increased", "%", "percent", "learned", "ended up"). The text is the answers given to the current
  question plus the draft.
- **Rationale**: cheap, private, predictable; grading judges structure for real in 007.

## R8. Reusing 003's file helpers

- **Decision**: `questionBank/index.ts` also exports `writableLibrary`, `writeFileAtomic` and
  `serialized` (existing functions) for the practice module, and the content routes add
  `GET /api/personas`. The AI layer gains `JobAi.setting()` (the resolved provider, model and
  effort, `fake` in test mode) and the fake provider records each conversation message
  (`kind: 'send'`) so tests can prove the scratchpad never leaves (SC-005), and accepts
  `{ fail: <kind> }` items in a conversation script.
- **Rationale**: one atomic-write implementation (D-043/D-060 pattern); the session file must
  record what was used (brief); tests need the message log.

## R9. Clock and pause

- **Decision**: the server owns time: `started`, `paused_ms` and a `pausedAt` while paused; the
  view carries `elapsedMs` and `remainingMs` (minute lengths) computed with an injected `now()`.
  The browser counts down locally from the last view and re-syncs on each view. Time running out
  only changes the next step (close instead of a new question); it never interrupts a turn.

## R10. Focus mode routes

- **Decision**: `/live/:id` is rendered outside `AppLayout` (its own `<main>`, no navigation);
  `/feedback/:id` (the session-ended page, which 007 turns into the report) and `/practice` are
  inside it. Both `/live` and `/feedback` are already covered by the Practice destination.
- **Rationale**: README "Live screens run in focus mode with the app navigation hidden".
