# Architecture (v1 baseline, 2026-12-19)

This document settles the technical decisions the specs build on. The rules come from the
constitution (`.specify/memory/constitution.md`), and the screens come from `docs/wireframes/`.
Each feature's `plan.md` may refine these decisions; any change is logged in `docs/decisions.md`.

## Shape

```
interview-prep/
  apps/web/            Vite + React front end (routes = wireframe screens)
  apps/server/         Hono API on @hono/node-server, 127.0.0.1 only
  packages/shared/     zod schemas + TypeScript types shared by web and server
  content/             built-in seed content (Markdown/MDX + YAML), versioned in git
    questions/<category>/<subcategory>/*.md
    taxonomy.yaml  scale.yaml  rubrics/*.yaml  personas/*.md   (D-024)
  prompts/             one Markdown file per AI job and template (front matter = variables)
  config/ai.yaml       provider, model and effort per AI job
  e2e/                 Playwright specs (headless)
  docs/                wireframes, roadmap, decisions, architecture, milestone reviews
```

The user's own library defaults to `~/InterviewPrep` and has the same folder layout as
`content/`, plus `roles/`, `inbox/`, `plans/`, `sessions/`, `stories/`, `collections/`, `loops/` and `offers/` (see the
wireframes README). The app merges built-in and user content. A user file whose id matches a
built-in file overrides it.

## Why TypeScript end to end

- One language for the front end, the back end and the shared schemas, so a zod schema checks a
  question file on disk, an API response and an AI structured output alike.
- Markdown and MDX tooling (gray-matter, remark, MDX) is native to JavaScript.
- Tests are fast and in one runner: Vitest runs both apps in-process. Hono's `app.request()` tests
  routes without opening ports.
- The cost is that local speech models (faster-whisper, Piper) are Python. Voice arrives in M5 as
  two small local sidecars behind the STT and TTS interfaces (`sidecars/stt`, `sidecars/tts`),
  reusing `~/git/speech-to-text`. They are the only Python in the project.

## Storage: files, plus an in-memory index

- Every entity is a file with front matter, validated by a zod schema when it loads. Errors name
  the file and the field.
- At startup the server scans the content and library folders into an in-memory index. A file
  watcher (chokidar) keeps the index current when someone edits a file by hand or `git pull`s.
- The server's `apps/server/src/content/` module (feature 002) owns this: it reads both roots,
  merges them (the library taxonomy extends the built-in one, a library scale replaces it, other
  files merge by id), checks cross-file references, and swaps in a new immutable snapshot after
  each debounced rebuild. Its public interface is `createContentLibrary` in `content/index.ts`.
  File formats: `specs/002-content-library/contracts/files.md`.
- Writes (feature 003) go through the server's `apps/server/src/questionBank/` module, never into
  `content/`: it renders a question or collection to the documented file format, validates the
  rendered text with the same parser and reference checks used at load, writes it atomically
  (temporary file, then rename) into the library folder, and reloads the index before answering.
  Editing a built-in question or collection writes a library copy with the same id.
- Since feature 032 a question may also carry `why_asked`, `pitfalls` and `references` (title,
  author or publisher, year, url, accessed date). The detail page shows them when present, the
  coach's question context includes the why and pitfalls, the writer keeps them on a library copy,
  and summaries leave them out. The built-in bank holds about 290 researched non-coding questions;
  the plan catalog fills its 150-question cap round-robin by category (D-506 to D-510).
- Imports (feature 004) go through the server's `apps/server/src/questionImport/` module. The
  browser reads the chosen files as text and posts them; the server parses them as plain data
  (YAML-only front matter, `yaml`, `JSON.parse`, `csv-parse`), with limits of 1 MB per file,
  5 MB and 200 files per batch, 1,000 questions and 6 MB request bodies. It guesses categories
  from the taxonomy's names and `keywords` (a keyword matches the start of a word, but one whose
  last word has four letters or fewer only as that word plus a plain ending; 038, D-589), flags
  normalized-text duplicates, and checks each
  question with the `questionBank/` writer's load-time rules. On confirm the writer writes the
  whole batch (all or nothing, one reload) and a hand-made collection is created for it.
- There is no database in v1. A few hundred to a few thousand small files load in well under a
  second. If that changes, an SQLite cache can be added later; it must stay rebuildable from the
  files.
- Each session is saved as `sessions/<date>-<slug>/session.md`. Front matter holds the metadata
  and scores, and the body holds the transcript as readable Markdown. Grading output goes in
  `feedback.md` next to it (D-089).
- Practice sessions (feature 006) go through the server's `apps/server/src/practice/` module. It
  plans the questions (source, level, never practiced first), runs one interviewer conversation
  per session (`forJob('interviewer')`, prompts in `prompts/interviewer/`), drives each turn with a
  step instruction and a leading `[[FOLLOW_UP]]`/`[[NEXT]]`/`[[END]]` marker (D-075), and rewrites
  `session.md` (and `scratchpad.md`) atomically after every change. The transcript format is in
  `specs/006-text-mock-interview/contracts/files.md` (D-082); `packages/shared/src/sessionFile.ts`
  renders and parses it. Interviewer turns stream to the browser as NDJSON over the POST that
  sends the answer (D-079) and run to completion on the server even if the page goes away
  (D-080). Live sessions are held in memory; after a restart a session reads back from its file
  as `interrupted`.
- Feedback reports (feature 007) go through the server's `apps/server/src/feedback/` module. It
  picks one rubric per session (question references, else the type's rubric for the level's
  track, else `general`; D-095), makes one `forJob('grader').complete` call with prompts from
  `prompts/grader/` and the `GradeSchema` (300 s limit, D-094; since 026 it has minimums only and
  `feedback/limits.ts` trims a grade to the report's `GRADE_LIMITS`, with one automatic retry on an
  unusable answer, D-442), checks every quote against the
  candidate's own answers (repair near-exact, drop invented, refuse when more than half are
  invented; D-096), and writes `sessions/<id>/feedback.md` atomically: YAML front matter holding
  the whole report (the source of truth) and a generated readable body (D-093). Progress streams
  as NDJSON over `POST /api/sessions/:id/feedback`, and a second request joins the running grade
  (D-097). Rubrics live in `content/rubrics/*.yaml` with optional `tracks` and per-dimension
  `signals`. File format: `specs/007-feedback-report/contracts/files.md`.
- The session record (feature 008) is the server's `apps/server/src/history/` module. It keeps an
  in-memory index of `sessions/<id>/session.md` and `feedback.md`, checked against each file's
  stats on every request (changed files re-read, removed folders dropped; D-109), so hand edits and
  sessions written during the run show at once; nothing else is stored. It answers the filtered,
  searched list (`GET /api/history`; search folds case and accents and returns one snippet per
  session, D-110), the attempts at one question (`GET /api/questions/:id/attempts`) and delete
  (`DELETE /api/sessions/:id`, refused while running or grading). The session page reuses 007's
  `GET /api/sessions/:id/feedback`. Contracts: `specs/008-history/contracts/`. Since 030 the
  History answer also lists coach conversations (a second stat-checked index of `coach/*.md`,
  parsed with the coach module's exported `readConversationText`, searchable like transcripts)
  and the plan's span, each record's plan week and the plan items a session counted for, from
  the plan view passed in as a function (`app.ts` wires it late, since the plan reads history's
  facts). Other modules' `list()` stays sessions only; the route uses `record()`. Contracts:
  `specs/030-history-polish/contracts/`.
- Roles (feature 009) go through the server's `apps/server/src/roles/` module. Each role is a
  library folder `roles/<slug>/` holding `role.yaml` (snake_case, `RoleFileSchema` in shared) and an
  append-only `timeline.jsonl` (`TimelineEventSchema`, one event per line; bad lines are reported
  by number). The role index is stat-checked on every read like 008's (D-125). Every change reads
  `role.yaml` from disk, applies a pure rule, writes it atomically through one queue and appends its
  timeline events. "Suggest level" makes one `forJob('calibration').complete` call (prompts in
  `prompts/calibration/`) with only the role's company, title, track, level name and job
  description plus the track's levels, and an answer schema whose level is an enum of that track
  (D-126). The answer is stored as `level` with `status: suggested`, or as a pending `suggestion`
  beside a confirmed level (D-124); only the person's confirmation sets `status: confirmed`. AI
  failures answer 502 `ai_failed` and change nothing (D-127). Contracts:
  `specs/009-roles-pipeline/contracts/`.
- The context inbox (feature 010) goes through `apps/server/src/inbox/`. Each item is
  `inbox/<date>-<slug>.md` (YAML front matter: title, source, received, status, role, extraction,
  suggestions with their state; the raw text as body). Pasted text and dropped `.txt`, `.md`,
  `.eml` (postal-mime) and `.pdf` (unpdf) files become items; files saved into `inbox/` are
  adopted on the next list or when the chokidar watcher (depth 0, injectable like 002's) settles,
  and their originals move to `inbox/done/` (D-135, D-138). Extract runs only on press: one
  `forJob('extraction').complete` call per item (prompts in `prompts/extraction/`), the answer
  checked against a schema and every suggestion's quote looked up in the text with the shared
  `findQuote` (D-139); suggestions without their quote are dropped and counted. Applying a
  suggestion writes through the roles module (`applyChange`, `create`, D-140) with `via` on the
  timeline event, and appends a line to `inbox/changes.jsonl`; Undo reverts it, or refuses when
  the role changed since (D-132, D-146). Questions in an item, and text pasted in Import
  (`POST /api/import/paste`), go through 004's review step (D-145). Contracts:
  `specs/010-context-inbox/contracts/`.
- Practice for a role (feature 011) spans the roles, practice and history modules. Job
  description themes live in `roles/<slug>/themes.yaml` (status, `extracted_with`, a 16-hex
  fingerprint of the job description that marks them out of date when it changes, D-157). They are
  extracted only on press by one `forJob('extraction').complete` call (`prompts/extraction/themes-*`)
  that sends only company, title and job description; quotes not found with `findQuote` are
  dropped and counted (D-158). Saving the list confirms it, and only confirmed themes are used
  (D-154). A session with `setup.role` is checked against the role (`practice/roleContext.ts`:
  active, the round one of its own). Questions are ordered by a deterministic theme score (3 tag,
  2 subcategory, 1 title or text, per theme, D-159), then never practiced first. The interviewer
  gets the role through `prompts/interviewer/role-context.md` in the `role_context` variable
  (D-161). The session front matter keeps `role` and `round`. When a role session ends with at
  least one answer, a `practiced` event is appended to the role's timeline (D-155, D-160). History
  filters by `role`. Round names map to types and personas through the `rounds` words in
  `content/taxonomy.yaml` and persona front matter (D-153, D-163). Contracts:
  `specs/011-practice-for-role/contracts/`.
- The prep plan (feature 012) goes through `apps/server/src/plan/`. One plan lives in
  `plans/main/` (D-175): `intake.yaml` (the Getting started answers), `plan.yaml` (start Monday,
  weekly minutes, rules, layers with the dated rounds they are keyed to, weeks of items, readiness
  targets) and an append-only `changes.jsonl` (change lines with before/after patches, and undo
  lines, D-178). Build saves the intake, then makes one `forJob('planner').complete` call
  (`prompts/planner/`, 300 s) outside the write queue; the answer is checked against the library
  (`answer.ts`: unknown layers, weeks and references dropped and counted) and the rules are
  enforced in code (`enforce.ts`: items moved off non-practice days, mocks over the limit and
  overlay items trimmed until the foundation floor and the weekly capacity hold; a week without
  foundation time rejects the draft, D-177). Item states from sessions (`progress.ts`, D-180),
  readiness labels (`readiness.ts`, D-181), layer shares and week flags are derived on read, never
  stored. Every read first reconciles round dates with the roles (`adjust.ts`): a moved round
  shifts its keyed items by whole plan weeks and logs `auto-adjust` (D-179). Undo applies a line's
  `before` patch only while the plan still holds its `after` (else 409 `overtaken`). What changed
  merges `inbox.changes()` into the plan's log without moving files (D-172); facts come from
  `history.facts()` (D-182). Contracts: `specs/012-prep-plan/contracts/`.
- The coach's pick (feature 013) goes through `apps/server/src/picks/`. Candidates are computed in
  code from the plan view (012's item states and readiness, never re-derived), active roles'
  dated rounds, `history.facts()` (with rubric dimension scores, D-198) and the library:
  this week's to-do items with a Practice prefill, rounds in the next 14 days not covered by an
  item, weak rubric dimensions of the newest 5 graded sessions of the last 30 days, and the first
  never-practiced question of a weak category (`candidates.ts`). `score.ts` scores them with the
  formula of D-195 (the parts are stored per pick) and merges candidates that open the same
  Practice prefill. The top 3 are worded by one `forJob('coach').complete` call
  (`prompts/coach/picks*`, 120 s) that answers by number and may only reorder them (D-197); a
  failure keeps the template reasons from `reasons.ts` and records the message. The result is
  cached in `plans/main/picks.yaml` with the day, `generated_at` and a basis hash of the inputs
  (`file.ts`, D-196); `GET /api/picks` never calls the AI and says `pending` when the cache is
  out of date, and the screens then ask `POST /api/picks/refresh` (single-flight, D-191). Not
  today is stored for the day in the same file (D-192). Today (`apps/server/src/today/`,
  `GET /api/today`) owns no file: it reads the plan view, roles, history and the inbox. Contracts:
  `specs/013-today-and-picks/contracts/`.
- Re-planning (feature 014) lives in the same module, `apps/server/src/plan/`, and shares the
  plan's queue, files and change log. The schedule state (on track, slightly behind, behind, at
  risk) is computed in code from item states, due days and dated rounds (D-212). When a plan is
  only slightly behind, the plan read rolls missed items forward once (`rolled: true`) and logs
  an `auto-adjust` line with Undo. The four catch-up options (Trim to essentials, Add time, Narrow
  focus, Pause for a week) and the "Fit to N h" week options are deterministic. They use one value
  score and one placement routine (D-214, D-215). Rebuild makes one `planner` call
  (`prompts/planner/replan.md`). Its answer goes through 012's `checkAnswer` and `enforcePlan`
  with per-week capacities, and the result is kept in `plans/main/proposal.yaml` until Apply.
  Previews carry a basis hash of the plan, the item states and the day. Apply refuses a stale
  basis (409 `stale`), then writes one `re-plan` line that holds the whole previous plan, so one
  Undo reverts it (D-218). `diffOf` and the `PlanDiff` component are public, so 015's proposals
  can reuse them. Contracts: `specs/014-replan/contracts/`.
- Coach chat (feature 015) lives in `apps/server/src/coach/`. Each conversation is one file,
  `coach/<date>-<mode>-<slug>.md`: front matter (mode, title, the sources it may see, provider,
  model and effort, the linked session or question, proposals and their state) and a readable
  transcript under `## You · <time>` and `## Coach · <time>` headings (D-229). A reply runs on the
  `coach` job's long-lived conversation (`openConversation`, prompt id `coach/<mode>`, system =
  `prompts/coach/system.md` plus the mode's prompt). The context is rebuilt from the other
  modules' public views on every message, within fixed budgets per source (24,000 characters in
  all, D-225; 27,000 with 019's story bank, D-309), and sent wrapped by
  `prompts/coach/context.md` only when it changed (D-223). A
  conversation opened again, or after a failure or Stop, starts a new provider conversation that
  first gets the newest 30,000 characters of the transcript (`prompts/coach/resume.md`, D-230).
  A plan change is a `<plan-change>` JSON block at the end of a reply; the stream filter keeps it
  out of the shown text (D-221, D-226). The plan module turns it into a proposal with 012's
  enforcement (`plan/coach.ts`, `trimIncoming`), previews it with 014's `diffOf` and basis, and
  applies it through the same `writeProposal` path as a re-plan: one `coach` line, one Undo
  (D-227, D-228). Contracts: `specs/015-coach-chat/contracts/`.
- Coach dictation (feature 027) adds "Message by" (Push to talk, Hands-free, Typing) to the coach
  composer with one input visible at a time, like the live screen (D-420, D-457). It reuses 016's
  `VoicePanel` with the transcriber passed in: live sessions pass `sessionTranscriber(id)` (the
  recordings upload), the coach passes `localTranscriber` (`POST /api/stt/transcribe`, which keeps
  no audio, D-458). The caller sets the panel's wording. The mode and the typed draft live in the
  screen (`coach/useComposer.ts`, not saved, D-454); a dictated message is an ordinary coach message,
  and the file format is unchanged (D-456). A send resolves once the coach has the message saved, so
  the voice review closes while the reply streams.

## AI: Claude and Gemini through their CLIs

Every AI job goes through an `LlmProvider` interface. v1 has two real implementations, each
running a CLI the user is already signed in to:

- **`ClaudeCliProvider`** runs `claude -p`. It is the default for every job. Pattern proven in
  `~/git/open-language/backend/app/services/llm/claude_code/`.
- **`AntigravityCliProvider`** runs `agy -p`, which serves Gemini models. Pattern proven in
  `~/git/open-language/backend/app/services/llm/antigravity/`.

The details below describe `claude`. `agy` takes the same flags (`--model`, `--effort`,
`--json-schema`, `--output-format json|stream-json`, `--input-format stream-json`,
`--disable-slash-commands`) and adds its own lockdown, described after the model table.

- **One-shot jobs** (grading, extraction, planning) run
  `claude -p --model <id> --effort <level> --output-format json --json-schema <schema>` with the
  prompt on stdin. The structured result is validated again with zod.
- **Live interviewer and coach turns** use one long-lived process per session
  (`--input-format stream-json --output-format stream-json --include-partial-messages`), so each
  turn avoids process startup and text streams to the UI.
- **Isolation flags** on every call: `--safe-mode`, `--tools ""` (no tools) unless the job needs
  them, `--no-session-persistence`, `--disable-slash-commands`, and a replaced `--system-prompt`
  loaded from `prompts/`. Never `--bare` (it switches sign-in to API keys). Each process runs in a
  fresh private temporary folder (D-070). Research is the one job with tools: `--tools "WebSearch,WebFetch"`.
- **Failures** (CLI missing, not signed in, timeout, schema mismatch) surface as typed errors
  with a plain message in the UI. The app never falls back to another provider or model.
- **Tests** use `FakeProvider`, which returns scripted responses from fixtures. No test spawns
  `claude`.
- **Billing.** Calls use the user's Claude Code sign-in, so usage counts against that account's
  Claude Code limits. No API key is involved.

### Models and reasoning per job (`config/ai.yaml` defaults)

Pin full model IDs rather than aliases (`opus`, `sonnet`), because aliases move when a new model
ships and would change grading without a decision. Effort is `low | medium | high | xhigh | max`
and controls reasoning depth. On Opus 5.5 thinking is always on, and effort is the lever.

| Job | Default model | Effort | Why |
|-----|---------------|--------|-----|
| `interviewer` (live turns, follow-ups) | `claude-opus-5-5` | `low` | Latency matters. A strong model at low effort chats well and keeps follow-ups sharp. |
| `grader` (rubric scoring, stronger outline) | `claude-opus-5-5` | `high` | Technical judgment is the product. Try `xhigh` if grading looks shallow. |
| `coach` (chat, debriefs, recommendations) | `claude-opus-5-5` | `medium` | Reasoning over history, at conversational speed. |
| `planner` (plan generation, re-plan) | `claude-opus-5-5` | `high` | Multi-constraint scheduling, run rarely. |
| `extraction` (inbox, import, job descriptions) | `claude-opus-5-5` | `low` | Structured extraction is easy and runs often. |
| `calibration` (a role's level on the app scale) | `claude-opus-5-5` | `medium` | A judgment call over a small input, run rarely (D-118). |
| `research` (company agents, with web tools) | `claude-opus-5-5` | `medium` | Many tool calls. Higher effort costs time for little gain. |

Alternatives, each a one-line config change:
- `claude-sonnet-5-5` is faster and cheaper, and suits `interviewer`, `extraction` and
  `research` if latency or limits bite.
- `claude-haiku-5-5` is the cheapest, for bulk extraction.
- `claude-fable-5-2` is the most capable model but slower and pricier, for `grader` on
  system-design or staff-level answers if you want the best judgment.

Settings shows this table per job with a provider picker and a live status. `config/ai.yaml` holds
the documented defaults and is read only; changing a row writes your own `ai.yaml` next to the app
config (`~/.config/interview-prep/ai.yaml`), which overrides the defaults job by job (D-063):

```yaml
jobs:
  interviewer: { provider: claude, model: claude-opus-5-5, effort: low }
  grader:      { provider: claude, model: claude-opus-5-5, effort: high }
  # e.g. compare graders:  { provider: antigravity, model: gemini-4-hydrogen, effort: high }
```

### Gemini through the Antigravity CLI (`agy`)

- **Models** come from `agy models` (today: Gemini Helium and Gemini 4 Hydrogen, each at
  low/medium/high/xhigh). That list reports each model with its effort level; Settings groups it
  into families and offers only the listed efforts. Calls pass `--model <family> --effort <level>`
  like Claude (D-064); `agy` refuses a pair it does not offer before any model call.
- **Lockdown** follows open-language's research. Every call runs in a fresh, empty temporary
  folder that is deleted afterwards. It also passes `--sandbox`, `--disable-slash-commands`, and
  `--settings` with a deny list (command, read_file, write_file, read_url, execute_url,
  download_url, mcp). The prompt goes on stdin, never in argv.
- **Research** needs web access, so in v1 it stays on Claude. Allowing `read_url` for `agy` is a
  later option once its behavior is checked.
- **Same rules as Claude:** typed failures (missing, signed out, quota from `agy usage`,
  timeout), no silent fallback, and a fake provider in tests.
- **No system prompt flag:** the system prompt travels in an `<instructions>` block at the start
  of the first message, after the text-only preamble in `prompts/system/text-only.md` (D-067).

### The AI module (feature 005)

`apps/server/src/ai/` is the only code that knows the CLIs. Its public interface (`ai/index.ts`) is
`createAiRuntime(...)`, whose `forJob(job)` returns `complete({ promptId, system, prompt, schema })`
(one structured answer, validated with zod) and `openConversation({ promptId, system })` (one
long-lived process; `send(message)` streams text pieces). Command lines are pure functions
(`claude/command.ts`, `antigravity/command.ts`), processes start through a `CliSpawner` seam, and
the adapters are tested against recorded output in `ai/fixtures/`. Status checks spend no model
call (`claude --version`, `claude auth status --json`, `agy --version`, `agy usage`,
`agy models`) and are cached until "Refresh status". `npm run smoke:ai` is an opt-in live check
outside `test:all`; set `AI_PROVIDER=fake` (and optionally `AI_FAKE_SCRIPT=<yaml>`) for the fake
provider.

- Story bank (feature 019) lives in `apps/server/src/stories/`. Each story is one file,
  `stories/<slug>.md`: front matter (title, competencies, tracks, roles, metrics, strength,
  `last_rehearsed`, source and its reference, `draft`, created and updated) and a body of notes
  plus `## Situation`, `## Task`, `## Action`, `## Result` sections (D-302). The index is rebuilt
  from the stat-checked files on every read; a bad file is listed by file and field. Competencies
  are the behavioral and people-management subcategories plus the accepted values of active
  roles; fit and the coverage matrix are pure functions in `packages/shared/src/stories.ts`
  (strong = tagged, four parts, a number, not a draft, strength unset or 3+; D-305). "Save as
  story" prefills from the report's stronger outline without AI (D-304). An inbox
  `story-candidate` writes a draft story on Apply and its change-log line keeps the draft's
  `updated` time, so Undo removes it only while unchanged (D-312). Rehearse builds a one-question
  practice setup (`rehearsal.ts`, D-307, D-308) with `story:` in the session file: the interviewer
  gets `prompts/interviewer/story-context.md`, the grader gets the numbered key points and answers
  `storyPoints`, the report gets a `story` section, and the session's end writes
  `last_rehearsed`. The story service is created before practice and reads history's facts late
  (plan Complexity Tracking). Coach (`stories` source), plan items (`story`, D-310) and the
  coach's pick (`story` source, base 25, `stale` and `gap` parts, D-311) read the same service.
  Contracts: `specs/019-story-bank/contracts/`.

### Company research (feature 018)

`apps/server/src/research/` runs the `research` job: the only job whose command line enables
`--tools WebSearch,WebFetch` (and the same `--allowedTools`), with the usual isolation flags. A run
starts only when the person presses Research or Refresh, takes one structured call with a
15-minute limit, and streams `started` then `done` or `failure` as NDJSON; a second request while
it runs joins it. The request (`prompts/research/company.md`) holds the company, role title,
track, level names and the public job description, nothing else (constitution V). The answer is
checked in `answer.ts`: only `http(s)` sources count, findings without one are dropped and
counted, every source gets the run's date as `accessed`. The brief is written to
`roles/<slug>/research/<date>-brief.md`: YAML front matter is the record (sources, sections,
suggestions and their states, `generated_at`, provider/model/effort), the Markdown body is
regenerated for reading. Suggestions are accepted or dismissed one at a time (`suggestions.ts`):
values go to `role.yaml` `values:` and into grading as an appended "Company values" rubric
dimension plus the grader prompt's `company_values` variable (behavioral and people-management
sessions for that role); the persona becomes `personas/<role-slug>-<name>.md` with
`source: research`, `role:` and `sources:` (offered in Practice only for that role); reported
questions go through the import review and are written with `source: research`,
`verified: false` and `source_url` into the hand collection "Reported: <Company>". Level and
process hints are shown, never applied. `npm run smoke:research "<Company>"` is an opt-in live
run outside `test:all`.

## Voice: local speech to text (feature 016)

- **Sidecar.** `sidecars/stt/` is a uv project (Python 3.12, faster-whisper; `uv sync --project
  sidecars/stt`, plus `--extra cuda` on NVIDIA computers). It is a stdlib HTTP server bound to
  127.0.0.1 on a free port, announced as one JSON line on stdout; it exits when its stdin closes.
  `GET /health` reports the model state, `POST /transcribe` takes audio bytes and returns text,
  segments and word timings, `POST /download` fetches a model only when asked. The model loads
  lazily: CUDA float16, then int8_float16, then CPU int8 for device `auto`; pip-installed NVIDIA
  libraries are preloaded. Adapted from `~/git/speech-to-text` (credited in the source).
- **Server.** `apps/server/src/stt/` is the only code that knows the sidecar. Its interface is
  `createSttRuntime(...)` with an `SttProvider` (`local` or `fake`, picked by `STT_PROVIDER=fake`
  and `STT_FAKE_SCRIPT=<yaml>`). It runs the sidecar's `.venv` Python as a managed child on first
  use (or at launch when the setting says so), restarts it on demand, and turns every problem into
  a typed `SttFailure` (not installed with the setup command, model download needed, crashed,
  timeout, no GPU). There is no cloud speech to text and no fallback to one.
- **Browser.** The live screen records with MediaRecorder, measures the level for the meter and
  the hands-free silence detection, and posts the recording to
  `POST /api/sessions/:id/recordings`. The server transcribes it and holds it until the answer is
  sent; the audio is written to `sessions/<id>/audio/answer-<n>.webm` only when "Keep the audio"
  is on. Audio never leaves the machine and never goes to an AI provider.
- **Delivery.** Fillers (`config/fillers.yaml`), pace, length and long pauses are computed in
  `packages/shared/src/delivery.ts` from the transcript and word timings, and saved per voice
  answer in the session file's front matter (`delivery:`).
- **Time to start (026).** On the live behavioral layout the browser measures, per answer, the
  time in which the question was delivered (turn finished, not paused, interviewer voice silent)
  until the mic press, the first typed character or, in hands free, the first heard word
  (`apps/web/src/practice/startClock.ts`). The answer's POST carries `startMs`; the server caps it
  at the session time since the last interviewer turn and saves `time_to_start: [{ answer,
  seconds }]` in the front matter (only when non-empty, D-448). The report's Delivery card and a
  Trends tile read it. The live screen shows one input for the chosen answer mode (D-420).
- **Settings.** Defaults in `config/stt.yaml`, personal values in `stt.yaml` beside the app config.
  While the model downloads, its progress is the size of the model's Hugging Face cache folder
  against the model's listed size (025, D-438); the sidecar is unchanged.
- **Restore defaults (025).** AI per job, Speech to text and Voices each expose their defaults in
  their view and a `POST …/restore-defaults` that removes the restorable keys from the personal
  file (AI: every job; speech: model, device, start at launch; voices: both voices, speed, start
  at launch). Keep-audio, the voices folder and the library folder are never restored (D-434).
- **Tests.** pytest tests mock the engine and run in `test:all` in a throwaway environment holding
  only pytest; Node tests use a fake sidecar process and the fake provider; E2E uses the fake
  provider and Chromium's fake microphone, headless. `npm run smoke:stt` is the opt-in live check
  on a bundled WAV.

## Voice: spoken voice (feature 017)

- **Sidecar.** `sidecars/tts/` is a second uv project (piper-tts; `uv sync --project sidecars/tts`)
  with the same protocol as the speech to text sidecar: 127.0.0.1, a free port announced on
  stdout, exit on stdin EOF, exit code 3 when Piper is missing (D-259, D-264). `GET /health`,
  `GET /voices` and `POST /synthesize` (`{text, voice, speed}` → WAV). Voices are `<id>.onnx` plus
  `<id>.onnx.json` in `voices_dir` (default `~/.local/share/piper-voices`); up to three stay
  loaded. Patterns from open-language's Piper provider (credited in the source).
- **Shared process code.** `apps/server/src/sidecar/` holds what both sidecars share: the
  launcher (handshake, requests returning JSON or bytes, injected typed failures), the managed
  lifecycle (start once, relaunch on a settings change, crash bookkeeping) and the uv, venv and
  package probes.
- **Server.** `apps/server/src/tts/` is the only code that knows the TTS sidecar. Its interface is
  `createTtsRuntime(...)` with a `TtsProvider` (`local` or `fake`, picked by `TTS_PROVIDER=fake`
  and `TTS_FAKE_SCRIPT=<yaml>`). It resolves the interviewer and coach voices (automatic picks an
  English voice only; a picked voice that is gone is reported, never replaced), cleans the text,
  caches the WAV under `$XDG_CACHE_HOME/interview-prep/tts/` keyed by voice, speed and text
  (pruned above 100 MB, D-268), and turns every problem into a typed `TtsFailure`. A voice is
  downloaded only when you pick it in a role's voice list (D-262, D-266, D-438): the download runs
  in the background with its progress in the view, and the role's setting is saved only when it
  arrives (D-433). Only English voices are listed or used; a non-English voice set by hand is
  reported (D-409). No cloud TTS, no fallback.
- **Browser.** `apps/web/src/speech/` plays every spoken sentence through one shared audio
  element (D-269). The interviewer's turns are split into sentences while they stream and fetched
  ahead (D-265); the microphone opens only after playback is stopped, and hands-free waits for it
  to end (D-271). "Listen to feedback" reads a summary built from the report, with no AI call
  (D-260). Kept answer audio plays from `GET /api/sessions/:id/audio/:file`.
- **Privacy.** Settings › Privacy holds the keep-audio setting, the saved audio count and "Delete
  all saved audio" (removes each ended session's `audio/` folder and the `audio` keys, D-263).
- **Settings.** Defaults in `config/tts.yaml`, personal values in `tts.yaml` beside the app config;
  both speech settings files are saved as patches (D-267).
- **Tests.** pytest mocks Piper and runs in `test:all`; Node tests use fake launchers and the fake
  provider; E2E uses the fake provider (silent WAVs) with Chromium's autoplay allowed, headless.
  `npm run smoke:tts` is the opt-in live check with the installed voices; it never downloads.

## System design diagrams: you really draw

The system design wireframe's canvas becomes a real drawing surface: the embedded **Excalidraw**
React component (MIT license). You drag boxes, arrows and labels as you would on a whiteboard.

The model never sees pixels. On each turn, and at grading, the app turns the Excalidraw scene
into a compact text description:

```
Components: Client; Load balancer; Redirect service; Cache (Redis); KV store
Connections: Client → Load balancer; Load balancer → Redirect service;
             Redirect service → Cache; Cache ⇢ KV store (on miss)
Notes on canvas: "p99 < 50 ms"
```

The interviewer can then ask about what you drew ("what happens on a cache miss?"), and the
grader scores the design from structure, not a picture. The scene JSON is saved with the session,
so the drawing reopens in History. A PNG snapshot for the model to look at is an optional later
step if the text form misses something.

### Feature 020 as built

- **One 006 session, not a new system.** `system-design` is a session type. The 006 live session
  (`apps/server/src/practice/liveSession.ts`) gets an optional design state: phases, board hashes
  and snapshots (`design.ts`), plus its own prompts (`designPrompts.ts`,
  `prompts/interviewer/system-design.md` and `design-*.md`). The marker filter, the transcript
  format, pause/resume/end, recovery and voice are reused unchanged. Every reply after the opening
  is a follow-up of the one question. The interviewer may start a reply with `[[NEXT_PHASE]]` to
  suggest moving on; the candidate decides (D-324).
- **Files.** The scene is saved as `sessions/<id>/diagram.excalidraw` (Excalidraw's own JSON, so it
  opens in Excalidraw; D-328) and the notes as `sessions/<id>/notes.md`. `session.md` front matter
  has a `design:` block with the phase, the phase timeline (`at_ms`, pauses excluded), the latest
  diagram text and the diagram text at each answer where it changed.
- **Serializer.** `packages/shared/src/diagramText.ts` is pure and has no Excalidraw dependency.
  It reads labeled shapes (including bound text), arrows and lines with bindings or the nearest
  shape within 40 px, frames and groups as boundaries, and free text as notes. Output is capped at
  4,000 characters (D-330).
- **Only changes are sent.** A board part (diagram text, notes) goes to the interviewer with an
  answer only when its hash differs from what it last saw. A restarted conversation gets the whole
  board again.
- **Grading.** The grader request adds a `# System design` section (`prompts/grader/design.md`) with
  the phase timeline, the final diagram text and the notes. The report gets a `design:` block: a
  per-phase review and up to six diagram comments. The rubric is
  `content/rubrics/system-design.yaml`.
- **Web.** `apps/web/src/design/` holds the notes, diagram panel and History view (the phase tracker gave way to the round header in 037).
  Excalidraw is loaded only through `React.lazy` (`LazyCanvas.tsx`), so it is a separate chunk
  (about 1.08 MB, 343 kB gzip, plus its CSS). The main bundle grew by 14 kB (4.4 kB gzip).
  Component tests replace `LazyCanvas` with a stand-in, so Excalidraw never loads in jsdom.
- **Offline.** `window.EXCALIDRAW_ASSET_PATH` points at `/excalidraw-assets/`. The Vite plugin
  `apps/web/excalidrawAssets.ts` serves the installed package's fonts there in dev and copies them
  (13 MB) into the build. The E2E journey checks that fonts load from there and that no request
  leaves 127.0.0.1 (D-329).

## Code editor and runner (M7)

CodeMirror 6 is the editor (MIT, light). Since feature 033, code runs in a container (rootless
Podman, or Docker), one pinned image per language, never on the host (D-517). The 021 notes below
describe the round; the runner paragraph there is replaced by "Feature 033 as built".

### Feature 021 as built

- **Problems.** A coding question carries an optional `coding:` block in its front matter
  (D-351): function name, signature and starter code for Python and TypeScript, example and hidden
  tests (`args`, `expected`), constraints, three or four hints, optional reference complexity and
  `compare: unordered`. The content index and the question API keep only a summary (hidden tests
  and hints stay in the file); a round reads the full block from the file when it starts. A
  library copy of a built-in question keeps the block when edited. Seven seed problems have it;
  their reference solutions pass every test in every language (`seedProblems.test.ts`). Since
  033 a problem gives one neutral `signature:` instead of per-language blocks (see below).
- **Round seam.** 006's live session takes an optional `Round` (`practice/round.ts`, D-348): the
  prompt id, the opening, the message after each answer, the turn kinds, the resume context,
  phases, the end hook and the extra front matter and view. 020's design round and 021's coding
  round both plug in there; phases share `packages/shared/src/phases.ts` and the web
  `PhaseTracker` (D-353: Clarify 5, Approach 5, Code 20, Test 7, Complexity 3, Wrap-up 5).
- **Runner (021, replaced by 033).** Each run made a fresh temp folder holding only the
  solution and a harness (`harness/harness.py`, `harness/harness.mjs`), spawns the language in
  its own process group with a minimal environment (`PATH`, `HOME` = the folder, `LANG`), and
  removes the folder afterwards. Limits come from `config/coding.yaml`: a wall-clock timeout
  (5 s) that kills the whole group, an output cap (64 KB) and a memory cap (256 MB: Python
  `RLIMIT_AS`, Node `--max-old-space-size`). TypeScript runs on the server's own Node (type
  stripping) with `--permission`, reads and writes allowed only in the run folder, no child
  processes, workers or network (D-352). Python runs with `-I -S -B`; the harness blocks
  sockets, subprocesses and `multiprocessing` with an audit hook and module stubs. The harness
  compares results itself and prints one marked JSON line per test, so printed output never
  confuses the protocol. **This is best-effort isolation of your own code on your own machine,
  not a security boundary (D-350).** Python is found on `PATH` (3.8+) or via
  `INTERVIEW_PREP_PYTHON`; without it Python runs answer a typed "Python not found" status and
  TypeScript still works. The runner tests run real processes (Python must be installed, D-356).
- **Session folder.** `solution.py` / `solution.ts` (033: and `solution.js`, `Solution.java`,
  `solution.cpp`, `solution.go`, `solution.rb`) hold the code (D-349); `session.md` front
  matter `coding:` holds the language, phase timeline, hints with times, nudge times, run count,
  the last run and the final evaluation (D-346). At the end the final code runs against every
  test unless that exact code was just submitted (D-354).
- **Interviewer.** `prompts/interviewer/coding*.md`. With each answer it gets the phase and its
  time, the code with line numbers only when it changed since its last turn, the latest results
  only when new (hidden tests as counts), and any silence nudges (D-343).
- **Hints.** Rungs 1-2 are the prepared hints; later rungs are tailored to the current code by
  one `coach` job call (`prompts/coach/coding-hint.md`), falling back to the prepared hint with a
  note (D-344). Hints are not in the transcript; each one caps Independence at 5 minus hints
  (D-347).
- **Silence nudge.** The page counts silence (no edit, answer, interviewer turn or run; paused
  while tests run or the interviewer replies) and after `silence_nudge_seconds` (60) asks the
  server for one line from `prompts/interviewer/coding-nudges.md`, shown as the interviewer
  (D-345). No AI call.
- **Grading.** `content/rubrics/coding.yaml` (six dimensions, every EM and IC level);
  `prompts/grader/coding.md` adds the final code, results with hidden tests, hints, the cap and
  phases. The report adds tests, hints, the complexity verdict, comments by code line and the
  phase review; History shows the final code read-only and the final results.
- **Bundle.** CodeMirror loads only through `React.lazy` (`coding/LazyEditor.tsx`): a separate
  chunk fetched when a coding screen opens. Component tests replace the editor with a textarea;
  the E2E journey types into the real editor. Since 033 each language's mode is its own chunk
  (`coding/editor/modes.ts`), see below.

### Feature 033 as built

- **Languages.** Python, TypeScript, JavaScript, Java, C++ (C++20), Go and Ruby
  (`packages/shared/src/codingLanguages.ts`, D-518). Java and C++ solutions are a public method of
  `class Solution`; the others are a top-level function (D-520).
- **Neutral signature** (`codingTypes.ts`, D-524). A problem's `coding:` block gives
  `signature: name(p: T, …) -> R` with `int`, `long`, `double`, `bool`, `string`, `T[]` and
  `map<string, T>`, plus `todo:` for the starter comment; every language's signature and starter
  are generated, and `starters:` may override one. Test arguments are checked against the types
  when the file loads. The 021 form (`function:` plus `languages:` for Python and TypeScript)
  still loads and offers those two languages only.
- **Images** (`config/coding-images.yaml`, D-522). Python 3.13, Node 24 (TypeScript by type
  stripping, and JavaScript), Eclipse Temurin 25 JDK and Ruby 3.4 are pulled by manifest digest;
  C++ (GCC on Alpine with a precompiled `bits/stdc++.h`) and Go 1.25 (a pre-built standard
  library cache) are built from `config/coding-images/*.Containerfile` on pinned bases and tagged
  `localhost/interview-prep-<id>:<hash of the Containerfile and its files>`. About 1.27 GB in
  all. Images are set up only by `npm run coding:images` or Settings › Code runner; a run or a
  test never pulls or builds (`--pull=never`).
- **Runtime detection** (`coding/detect.ts`). `runtime: auto` in `config/coding.yaml` tries
  rootless Podman, then Docker; `podman` or `docker` forces one. `info` must answer without server
  errors. Rootless Podman without the cpu cgroup controller cannot take `--cpus`, so the CPU is
  then limited by the time limit only, and Settings says so.
- **A run** (`coding/runner.ts`, `command.ts`, `languages.ts`, D-519, D-523). A fresh container
  per run: `run --rm -i --pull=never --network=none --read-only`, `/tmp` a 128 MB tmpfs, the code
  folder mounted read-only at `/src`, user 65534, `--cap-drop=ALL`, `no-new-privileges`, memory
  (swap = 2×), pids 128, CPUs 1 where supported, labels with the server's pid, and an in-container
  `timeout -s KILL` backstop. Compile time (20 s) and run time (5 s) are limited separately: the
  run's clock starts at the harness's `started` marker. On a timeout or output overflow the
  server removes the container (`rm -f`). At start the server removes labelled containers whose
  owner process is gone. Harnesses per language (`harness/`) print one `@@<nonce> <json>` line
  per test with the value; the server compares (`codingCompare.ts`, D-525) and formats values.
  Compile errors name the line in the person's file, and a changed signature says which one to
  keep.
- **Latency** (fresh container, `add(1, 2)`, rootless Podman 5.7 on this machine): Python 0.3 s,
  TypeScript 0.24 s, JavaScript 0.2 s, Java 0.63 s, C++ 1.27 s, Go 0.35 s, Ruby 0.23 s.
- **API and Settings.** `GET /api/coding/runtimes` (tool, languages, images, setup),
  `POST /api/coding/check`, `POST /api/coding/setup` (202, polled each second for progress;
  409 `no_runtime`). Settings › Code runner shows the tool line, the image table and the setup
  button with its size; the live round's language list offers the problem's languages and marks
  those not set up, linking to Settings.
- **Tests.** Command construction, detection, images, glue and comparison are unit-tested with a
  fake tool. `runner.test.ts`, `seedProblems.test.ts` and `seedStarters.test.ts` run real
  containers in parallel and fail (never skip) with the setup command when the tool or an image
  is missing (`containerTesting.ts`). Route and round tests use a fake runner.
- **Bundle.** The editor chunk is 408 KB (130 KB gzip; 550 KB and 190 KB before, with Python and
  TypeScript built in). Modes load on first use: Ruby 5 KB, Go 31 KB, Python 44 KB, Java 53 KB,
  TypeScript and JavaScript 84 KB, C++ 104 KB (minified, before gzip).

### Feature 034 as built

- **The bank.** 146 coding questions, 145 with a `coding:` block (138 new in 034; bounded
  concurrency keeps none, D-538), in 15 subcategories (`content/taxonomy.yaml`, D-531): arrays and
  strings, two pointers and sliding window, stacks and queues, binary search, intervals, heaps and
  top-k, linked lists, trees (including tries), graphs, backtracking, greedy, dynamic programming,
  bits and math, data-structure design, concurrency. 34 easy, 83 medium, 28 hard. Easy problems
  are offered at Senior and Staff, medium and hard ones at all four IC levels, and the lighter EM
  set (48 problems, easy or medium) at EM and Senior EM (D-535). Each has examples, 6 or more
  hidden tests, constraints, 3 or 4 hints, reference complexity, `why_asked`, pitfalls and cited
  references; problems and tests are written in our own words with our own data.
- **Node types** (D-532, D-536). The neutral signature also takes `ListNode` and `TreeNode`, alone
  or in one list level. Test values are plain JSON: a list is the array of its values, a tree is
  level order with `null` for a missing child (trailing nulls trimmed), and `[]` is no node. Each
  harness defines the classes, builds them from the arguments and serializes returned nodes, with
  a 100,000-node cap that reports a cycle. Starters show the class definition as a comment.
  In Go the solution shares `package main` with the harness, so the harness and the generated
  `call.go` import every package under an `ipharness_` alias and name everything `ipharness_…`;
  the generated `nodes.go` declares only the node types the solution does not declare, and a
  solution's own `func main` is renamed in place (038, D-588).
- **Design problems** (D-537) are functions over operation lists (`runLru(capacity, ops, args)`),
  so they use the same harness and tests.
- **Correctness** (D-533, D-534). Every problem has a Python reference solution in
  `apps/server/src/coding/reference/<id>.py` (not shown to the user). `referenceSolutions.test.ts`
  runs each one against all its tests in real containers in test:all; `nodeTypes.test.ts` runs
  node problems in all seven languages; `seedCoding.test.ts` checks the bank's size, spread and
  completeness. `npm run coding:verify` (`scripts/coding-verify.ts`) is the full on-demand check:
  every reference against every test plus every language's starter against the examples.
- **Loading.** Front matter is parsed once per file text per process (`content/parse.ts`, D-544), so
  a snapshot rebuild over the larger bank takes about 120 ms; test inputs are kept to a few hundred
  values so the coding folder stays under 1 MB.

### Feature 036 as built

- **One workspace** (`apps/web/src/coding/workspace/`): header, two panes, a draggable and
  keyboard separator for each split (problem 25-60 %, start 38 %; console 15-70 %, start 30 %;
  5 % arrow steps, Home and End, double-click resets; sizes per round and solo in local storage,
  D-564), a console with Tests, Output (and Result in solo) and a summary line that Hide folds to,
  and shortcuts (Ctrl+Enter run, Ctrl+Shift+Enter submit, F6 between panes, ? for the list,
  Ctrl+Shift+M push to talk from `VoicePanel`). The page never scrolls (`height: 100dvh`); each
  pane scrolls. Width steps are CSS container queries on the workspace and the one-column phone
  layout a media query (D-565). The editor fills its pane (`LazyEditor fill`).
- **The round** (`practice/CodingLayout.tsx`, `RoundHeader.tsx`, `InterviewerDock.tsx`): the
  phase stepper of pills that never shrink (a phase menu under 1080 px), Problem / Hints /
  Transcript tabs, the interviewer docked under the problem with one answer input. The server
  side of the round is unchanged.
- **Solo practice** (`apps/server/src/solo/`, `routes/solo.ts`, `apps/web/src/solo/`). An attempt
  is a session folder with `type: solo-coding` and a `solo:` block in `session.md` (D-560); the
  interview fields are optional when `solo:` is present, and the practice routes refuse such a
  file (409 `not_interview`). Every request reads the file, changes it and writes it in one queue;
  code runs only through 033's container runner. Review my solution is one `grader` job call with
  `prompts/grader/solo-review.md`; the reference is read from `coding/reference/<id>.py` after a
  Submit (D-558 answer 3). History lists attempts as "Solo coding" (read-only at
  `/history/solo/:id`); facts carry `solo`, which plan progress counts for coding drills and Trends
  shows as its own card; readiness ignores them (no score).

### Feature 037 as built

- **The system design round uses the same workspace** (`practice/DesignLayout.tsx`). The
  workspace's right side is two named areas (`main`, `lower`): code and test results for coding,
  the canvas ("Diagram") and the notes ("Notes") for design; regions and separators are named from
  them. The notes pane is the workspace `Console` with Notes and "What the interviewer sees" tabs
  and the board's save state as its summary line; the notes text lives in the layout, so tab
  switches keep it. Design split sizes are kept apart (`interview-prep.workspace.design`).
- **Header and dock** are the coding round's `RoundHeader` (measured by `useHeaderFit`, which gained
  a `short` layout: the persona leaves the visible title, the pills tighten; D-583) and
  `InterviewerDock` with the compact voice row. Excalidraw follows its container's size, so the
  splitter and the narrow tabs need no extra code. Space on the canvas is the canvas's (D-582).
  `PhaseTracker` and `InterviewerPane` are gone; the server side of the round is unchanged.

## Trends and the readiness trend (feature 022)

- **Server.** `apps/server/src/trends/` owns no file. `GET /api/trends` reads `history.facts()`
  (each fact now carries the session's `delivery` list from 016) and the plan view's day and
  readiness rows, and computes the view in the pure `trendsOf` (`compute.ts`): the last 30 days
  (today − 30 to today, 013's window) and the 30 days before, running sessions left out. Type rows
  average each session's score (the mean of its report's rubric items, as readiness uses); the
  weakest card pools rubric item scores by id (three lowest, ties by name); delivery sums the voice
  answers with 016's `summarizeDelivery`. It depends on `history` and `plan`, so it is its own
  module (history must not import plan). No AI call.
- **Readiness model.** Readiness stays in `plan/readiness.ts` (D-181): the label rule and 013's
  summary rule are unchanged; each row also carries `previous` (the mean of the up to three graded
  sessions before the latest three) and `trend` (D-366, D-372). One rule, `changeOf` in
  `packages/shared/src/change.ts`, decides up, down or steady everywhere (0.2 points for scores,
  0.5 fillers per minute, 10 wpm; D-370). The web `readinessNumber` adds the trend, so every
  readiness label (Plan, Today, Roles, role Prep, Trends) shows it on hover and press.
- **Web.** `apps/web/src/history/TrendsPanel.tsx` (three cards with bars marked `aria-hidden`; the
  values are text), wording in `trendText.ts`. Contracts: `specs/022-trends/contracts/`.

## Full loop (feature 023)

- **A chain of ordinary sessions.** A full loop is no new engine (D-382): each round is a normal
  practice session of an existing type (open-ended, behavioral, people management, system design,
  coding), created through the practice service and run by the same live screen and round seam
  (D-348). The plan lives in `loops/<id>.yaml` (`LoopFileSchema` in
  `packages/shared/src/loops.ts`): level, length, answer mode, voice, the role, and 1-8 rounds of
  `{ name, type, persona, role_round?, session? }`. Each round's `session.md` front matter carries
  `loop: { id, round, of }`.
- **Server.** `apps/server/src/loops/` (`file.ts` reads and writes loop files atomically through
  one queue; `view.ts` builds the view from the file and `history.facts()`; `service.ts` plans,
  checks and starts rounds). `POST /api/loops` checks every round up front with
  `practice.check` (the same preparation as `create`, without writing) and refuses naming the
  round, then saves the file and starts round 1; `POST /api/loops/:id/next` starts the next round
  when none is running (409 `round_running`, `loop_finished`); `GET /api/loops/:id`. A role round
  link is set only while the role still has that round (D-384). `POST /api/sessions` refuses a
  body carrying `loop` (D-385).
- **Plan.** Practice for a role uses its upcoming rounds (011's naming rules; a round listing
  several interviews becomes one loop round each, D-387); General uses the track's standard loop,
  `loop:` in `content/scale.yaml` (D-378). Length is per round; design and coding keep 45 min
  phase timing (D-381).
- **Grading and readiness.** Rounds are graded only on press, one after another, with 007's grader
  from the loop page (`useGradeLoop`, D-379); no new AI job. The debrief is computed on read: the
  lower median of the round signals, capped at lean-no when any round is strong-no (D-377).
  Readiness and Trends need no loop rule: each graded round counts like any session of its type,
  role and round. History rows and the session page link to the loop.
- **Web.** `apps/web/src/practice/LoopRounds.tsx` (the Rounds section), `LoopEnding.tsx` (the
  between-rounds panel), `apps/web/src/loops/LoopScreen.tsx` (`/loops/:id`). Contracts:
  `specs/023-full-loop/contracts/`.

## Offers (feature 024)

- **Files.** One offer per role, `offers/<role-slug>.yaml` (`OfferFileSchema` in
  `packages/shared/src/offers.ts`: level name, level on your scale, currency, base, bonus percent,
  RSU or options equity with vesting, sign-on, team, team match, where you work, decide-by,
  status, notes, source `typed` or `inbox`), and `offers/priorities.yaml` for "What matters to
  you". Nothing else is stored: no market data and no currency conversion (D-006).
- **Pure rules in shared.** `yearOne()` (base + target bonus + sign-on + the first year's RSU vest
  when the cliff is at most 12 months; options are never valued), `equityText()`, `levelBelow()`
  and `negotiationSteps()` (deadline-ordered steps: more time, counter on level or on the package,
  team-match questions) are computed in code, never by the AI.
- **Server.** `apps/server/src/offers/` (`file.ts` reads and writes atomically through one queue;
  `service.ts` builds the view from the files and the roles, saves, deletes, sets the status,
  applies inbox terms and restores them on Undo). Routes: `GET /api/offers`,
  `GET|PUT|DELETE /api/offers/:role`, `PUT /api/offers/:role/status`, `PUT /api/priorities`.
- **Inbox.** Extraction gains an `offer` suggestion kind (`OfferTermsSchema`); Apply writes the
  item's role's offer (409 `no_role` without one) and logs the earlier file text, so Undo restores
  it byte for byte while the offer is unchanged since (409 `changed_since` otherwise).
- **Coach.** A new mode `offers` ("Offers and negotiation", prompt `prompts/coach/offers.md`, the
  existing `coach` job) with an optional `{ kind: 'offer' }` subject and a new context source
  "Offers and priorities" (on by default only in this mode, 4,000 characters). Role-play is an
  ordinary coach conversation: the coach plays the recruiter until you say "feedback" (D-393).
- **Privacy.** Offer terms stay in the library. They are sent only to the coach provider when the
  offers source is on, and to the extraction provider when you press Extract on an offer letter;
  never to research. The Offers screen, the offer form and the coach context panel say so.
- **Web.** `apps/web/src/offers/` (`OffersScreen` at `/offers`, `OfferTable`, `PrioritiesCard`,
  `NegotiationCard`, `OfferFormScreen` at `/offers/:role/edit`); the Roles board links to it with
  "Compare offers". Contracts: `specs/024-offers/contracts/`.

## Small talk (feature 028)

An optional warm-up before question 1 of a behavioral, people management or open-ended mock
("Start with small talk", off by default; refused for system design and coding with field
`smallTalk`). In a full loop it opens round 1 only, when round 1 is a conversation round (D-466).

- **Live session.** The app drives it like the rest of the interview (D-075, D-468): the system
  prompt gets a small-talk block shaped by the persona's `small_talk:` line, the opening step asks
  for a greeting and one light remark, and the interviewer moves on to question 1 with `[[NEXT]]`
  after at most two candidate replies (the second step forces it). The clock runs. Small-talk lines
  are stored as question 0: interviewer entries of kind `small-talk`, candidate entries of kind
  `answer`, under a `## Small talk` section that may only come first in `session.md`
  (`small_talk: true` in the front matter). They get no delivery, time to start or kept audio, and
  `isInterviewAnswer` keeps them out of role timelines, plan progress and history facts (D-465).
- **Rating.** `apps/server/src/feedback/smallTalk.ts` sends one `grader/small-talk` request with
  the `grader` job, beside the main grade (`Promise.all`), against `content/rubrics/small-talk.yaml`
  (never picked by `chooseRubric`). The rating is the mean of the dimension scores to one decimal.
  It is saved as `small_talk:` in `feedback.md`, with `{ failure }` instead when it fails, so the
  main report is always kept (D-467). The main grader never sees the small talk.
- **Web.** The setup's `SmallTalkChoice`, the live screen's "Small talk" tag and `SmallTalkCard`
  (in place of Answer shape), the report's `SmallTalkPanel` and the session page's "Small talk"
  transcript section. Contracts: `specs/028-small-talk/contracts/`.

## Live feedback and coach hints (feature 029)

The Feedback timing is `end`, `after-each` or `hints`; the last two only for behavioral, people
management and open-ended interviews (refused with field `feedback` otherwise; loops always use
`end`; D-475). Both run beside 006's turn stream as separate requests, never inside it (D-478):

- **Notes after each answer.** The live screen asks `POST /api/sessions/:id/answer-notes
  { answer }` for each interview answer once its turn is done (never small talk, never after the
  interview ended). `apps/server/src/feedback/answerNotes.ts` sends one `grader/answer-note`
  request with the `grader` job against the session's rubric (`gradingContext`) and the question's
  transcript up to that answer, retries once on an unusable answer, cuts the text to 300
  characters and saves it through `practice.saveAnswerNote`. Concurrent requests share one call.
- **Coach hints.** `POST /api/sessions/:id/coach-hints { auto?, draft? }`:
  `apps/server/src/practice/coachHints.ts` sends one `coach/live-hint` request with the `coach`
  job (question, the interviewer's latest words, the answers so far, the draft, finished stories'
  titles, competencies and results). The live session refuses hints during small talk, while
  paused, while the interviewer replies, after the end and past 3 per question; one runs at a time;
  one automatic hint per question with `hints`. A story id the coach invents is dropped.
- **Storage.** `answer_notes` and `coach_hints` in `session.md` front matter (written only when
  non-empty, D-479); the report reads them from the session view, so the grader request is
  unchanged and hints do not change scores (D-473). Time to start is unaffected (D-476).
- **Web.** `CoachPanel` (every conversation interview) and `AnswerNotesPanel` (`after-each`) in
  the live side column; the report's per-question "Notes during the interview" and "Coach hints
  used" lists and a "Coach hints used: N" fact. Contracts: `specs/029-live-feedback-and-hints/contracts/`.

## Testing setup (constitution II and III)

| Command | What it runs | When |
|---------|--------------|------|
| `npm run test:changed` | `vitest related` for changed files | While developing (TDD loop) |
| `npm test` | All Vitest projects (web + server + shared) | Before a commit |
| `npm run test:e2e` | Playwright, headless, parallel, against `AI_PROVIDER=fake` and a temporary library | When a screen changes (single spec), and at feature end |
| `npm run test:all` | typecheck + lint + Vitest + Playwright + both speech sidecars' pytest, prints duration, fails above 300 s | Feature done, milestone gate |
| `npm run screenshots` | Headless Playwright captures of each screen into `docs/milestones/MN/` | Milestone gate |

Playwright config is `headless: true` with no `--headed` or `--ui` scripts, so it never opens a
window or takes focus. Feature 001 sets all of this up.
