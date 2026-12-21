# Feature Specification: AI providers per job

**Feature Branch**: `005-llm-providers`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Feature 005-llm-providers (roadmap M2). AI providers behind one
interface, configured per job, with a Settings table. `LlmProvider` interface;
`ClaudeCliProvider` (`claude -p`) and `AntigravityCliProvider` (`agy -p`, Gemini, locked down as
in open-language), each one-shot with a JSON schema plus streaming sessions; `FakeProvider`;
`config/ai.yaml` per-job provider, model and effort; prompts as files; Settings provider table
with status and a Test button; typed failures; no fallback. Screen: app-settings (AI, per job;
notes 1 and 2)."

## Clarifications

### Session 2026-12-21

Autonomous mode: each answer is the recommended option, logged in `docs/decisions.md`.

- Q: Where are the person's AI choices saved: into the repository's `config/ai.yaml`, into the
  library folder, or into a personal file next to the app config? → A: A personal `ai.yaml` in the
  same folder as the app config file (`~/.config/interview-prep/ai.yaml` by default, next to
  whatever `INTERVIEW_PREP_CONFIG` points to). It overrides the repository's `config/ai.yaml` job
  by job; the app never writes `config/ai.yaml`, which stays the documented defaults.
- Q: How are effort levels sent to the Antigravity CLI, whose model list already carries the
  effort in each entry (`gemini-4-hydrogen-high`)? → A: As `--model <family> --effort <level>`
  (`--model gemini-4-hydrogen --effort high`), the same flags as Claude (constitution V); `agy`
  resolves the pair itself and refuses an effort the family lacks before any model call (verified
  with agy 1.6.1). Settings shows Gemini model families and only the efforts the CLI lists for the
  chosen family. (Revised at analyze: the first answer joined the pair into the model id and
  forbade `--effort`, which contradicted constitution V.)
- Q: What does test mode (`AI_PROVIDER=fake`) change? → A: Every job uses the fake provider
  whatever the config says; status checks report the fake CLIs as installed and signed in with a
  scripted Gemini model list; the AI box shows a "Test mode: AI calls use the fake provider"
  notice. Saving settings still writes the personal file, so E2E covers the real save path.
- Q: How long may a call run before it is stopped? → A: Test button calls 60 s, one-shot
  requests 180 s, each conversation turn 120 s, and status checks (auth status, usage, model
  list) 10 s. Callers may pass a shorter limit; there is no per-job setting in v1.
- Q: How does a Gemini conversation keep its context across turns, given the Antigravity CLI has
  no system prompt flag? → A: One long-lived `agy` process per conversation reading one
  stream-json message per turn, in a private folder created for the conversation and removed when
  it closes. The system prompt travels in an `<instructions>` block at the start of the first
  message, after a fixed "text only, never use a tool" preamble.

## User Scenarios & Testing *(mandatory)*

The user is the person preparing for interviews. They already use the Claude Code CLI, and may
also use the Antigravity CLI (which serves Google's Gemini models), signed in with their own
accounts. Every AI feature of the app (interviewer, coach, grader, planner, extraction, company
research) runs through one of those two CLIs. This feature gives the app that AI layer and a
place in Settings to see and choose, per job, which provider, model and reasoning effort is used,
whether it works, and what leaves the machine. No interview or grading screen uses it yet; those
arrive in features 006 and 007 and build on it.

### User Story 1 - See which AI runs each job and whether it is ready (Priority: P1)

The person opens Settings. The "AI, per job" box shows one status line per CLI ("Claude Code CLI:
signed in · version 2.1.353", "Antigravity CLI (Gemini): not installed") and a table with one row
per job: Interviewer, Coach and plan, Grader, Planner, Import and extraction, Company research.
Each row shows the provider, the model, the effort and a status ("ready", or why not). Two more
rows, Speech to text and Voices, say they arrive later (M5). Below the table a line states what
leaves the machine and that the app never switches provider silently.

**Why this priority**: the person must be able to see, before any interview, what the app will
use and whether it can work. Everything else in this feature serves this view.

**Independent Test**: start the app with the default configuration and open Settings; the table
shows the documented defaults (every job on Claude, Opus 5.5, efforts low / medium / high / high /
low / medium) and each CLI's status, with no model call made.

**Acceptance Scenarios**:

1. **Given** no personal AI settings, **When** the person opens Settings, **Then** every job row
   shows Claude, Opus 5.5 and the job's default effort, and the research row notes it uses web
   tools.
2. **Given** the Claude Code CLI is installed and signed in, **When** Settings loads, **Then** the
   Claude status line says signed in with its version, and Claude job rows say "ready".
3. **Given** the Claude Code CLI is missing, **When** Settings loads, **Then** the Claude status
   line says it is not installed and how to fix it, and every Claude job row shows "not
   installed" instead of "ready".
4. **Given** the Claude Code CLI is installed but signed out, **When** Settings loads, **Then** the
   status line says it is not signed in and to run `claude` in a terminal to sign in.
5. **Given** Settings is open, **When** the person presses "Refresh status", **Then** both CLIs are
   checked again and the lines update; otherwise the last check (kept by the app) is shown.
6. **Given** any state, **When** the person reads the AI box, **Then** a line says: cloud jobs send
   transcripts, role and plan data to the chosen provider, never audio; if a provider fails, the
   app says so and never switches provider on its own.

---

### User Story 2 - Change the provider, model or effort for a job (Priority: P1)

The person changes a select in a job row: the provider (Claude or Gemini (agy)), the model
(Claude: Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2; Gemini: the models the Antigravity CLI lists
on this computer) or the effort. The change is saved at once to their AI settings file and
announced ("Saved: Grader uses Claude Sonnet 5.5, effort high"). It survives a restart. The
Company research row does not offer Gemini: the option is shown disabled with the reason
(research needs web access, which stays on Claude in v1).

**Why this priority**: per-job choice of model and effort is the point of the feature
(constitution V): grading depth and interviewer speed are tuned here.

**Independent Test**: change the Grader model to Sonnet 5.5, reload the page and see it kept;
check the personal AI settings file holds the new value and nothing else changed.

**Acceptance Scenarios**:

1. **Given** the Grader row on Opus 5.5, **When** the person picks Sonnet 5.5, **Then** the change
   is saved, announced, and still shown after a reload.
2. **Given** the Interviewer row on Claude, **When** the person switches the provider to Gemini
   (agy), **Then** the model list becomes the Gemini models the CLI offers, the effort list becomes
   the efforts offered for that model, a model and the nearest effort are preselected, and the
   choice is saved.
3. **Given** the Company research row, **When** the person opens its provider select, **Then**
   Gemini (agy) is present but disabled, with the reason readable by mouse, keyboard and screen
   reader.
4. **Given** the Antigravity CLI is not installed (so it lists no models), **When** the person
   looks at any provider select, **Then** Gemini (agy) is disabled with the reason "Antigravity
   CLI not installed".
5. **Given** a save fails (for example the settings file cannot be written or holds invalid
   YAML), **When** the person changes a select, **Then** the row returns to the saved value and the
   error names the file and what to do; the file is never overwritten when it cannot be read.

---

### User Story 3 - Test a job with one tiny real call (Priority: P2)

Each job row has a Test button. Pressing it sends one tiny request (a fixed test prompt from the
prompts folder) through that job's provider, model and effort, and the row's status shows the
outcome: "works · 2.4 s" or the typed failure with its plain message (not installed, not signed
in, usage limit reached, model not offered, timed out, unreadable answer, crashed). "Test all"
tests every job one after another. A test is the only thing in Settings that spends a model call.

**Why this priority**: status checks prove the CLI is there and signed in; only a real call proves
the chosen model and effort work. It is the person's confidence check before an interview, but the
app is usable without pressing it.

**Independent Test**: with the fake provider, press Test on the Grader row and see "works"; script
the fake to fail with "usage limit" and see that message in the row.

**Acceptance Scenarios**:

1. **Given** a ready job, **When** the person presses its Test button, **Then** the button is
   disabled while the call runs, the row status says "Testing…", and then "works" with the time
   taken.
2. **Given** the provider reports the account's usage limit, **When** the test runs, **Then** the
   row shows the usage-limit message, and no other provider or model is tried.
3. **Given** the call takes longer than the test time limit, **When** the limit passes, **Then**
   the CLI process is stopped and the row says the test timed out.
4. **Given** the person presses "Test all", **When** the tests run, **Then** each row shows its own
   result as it finishes and "Test all" is disabled until the last one ends.

---

### User Story 4 - AI jobs for the features that follow (Priority: P1)

Later features ask the app's AI layer for a job by name ("grader", "interviewer") and receive
something that can (a) answer one request with a structured result checked against a schema, or
(b) hold a multi-turn conversation whose replies stream in as text. They never name Claude or
Gemini. The provider, model and effort come from the AI settings; the system prompt comes from a
prompt file. In tests and E2E, a fake provider answers from scripts, so no test ever starts a CLI.

**Why this priority**: features 006 (interviewer) and 007 (grader) cannot be built without it.
It has no screen of its own beyond Settings, so it is proven by integration tests.

**Independent Test**: in an integration test, ask for the "grader" job with the fake provider and a
schema, get a validated object back; ask for the "interviewer" job, open a conversation, send two
turns and receive streamed text for each; feed the real adapters recorded CLI output and get the
same results and failures.

**Acceptance Scenarios**:

1. **Given** a job configured for Claude, **When** a one-shot structured request is made,
   **Then** the Claude Code CLI is run with that job's model and effort, no tools (web tools for
   research only), no saved session, no slash commands, the job's system prompt, the schema, and
   the prompt on standard input; the answer is checked against the schema before it is returned.
2. **Given** a job configured for Gemini, **When** the same request is made, **Then** the
   Antigravity CLI runs in a fresh, empty, private folder that is removed afterwards, sandboxed,
   with every tool category denied, the prompt on standard input only, and the model entry that
   matches the configured model and effort.
3. **Given** an answer that does not match the schema, **When** it arrives, **Then** the request
   fails with "unreadable answer"; nothing is retried on another provider or model.
4. **Given** a conversation, **When** each turn is sent, **Then** the reply arrives as a stream of
   text pieces from one long-lived process for the whole conversation, and closing the
   conversation stops that process (and removes its folder for Gemini).
5. **Given** the fake provider is selected for the app (test mode), **When** any job is used,
   **Then** scripted answers are returned and no CLI is started.

### Edge Cases

- The personal AI settings file is missing: the repository defaults apply; the first change
  creates the file.
- The personal AI settings file has invalid YAML, an unknown provider, an unknown effort, or Gemini
  for research: Settings names the file and field, the defaults apply to the affected job(s), and
  the app never overwrites a file it cannot read.
- A hand-edited model that is not in the Claude list (for example an older full model id): it is
  kept and shown as an extra "custom" option in the model select.
- A Gemini model and effort pair that the CLI does not list: the row status says "model not
  offered" and names the model; the app does not pick another one.
- The Antigravity CLI is installed but listing its models fails: Gemini models cannot be chosen
  and the status line says the list could not be read.
- A CLI process exits without a result, or writes something that is not its event format: the
  request fails as "crashed" or "unreadable answer" with a plain message.
- The CLI writes partial lines or unknown event types: unknown events are ignored, non-JSON lines
  are skipped.
- A conversation turn is sent after the process died: the conversation reports the failure; it is
  not silently restarted on another provider.
- Two Test presses on the same row: the second is ignored while the first runs.
- Narrow screens (360 px): the table scrolls horizontally inside its box; selects stay labelled.

## Requirements *(mandatory)*

### Functional Requirements

**AI layer**

- **FR-001**: The app MUST define six AI jobs: interviewer, coach, grader, planner, extraction,
  research. Feature code MUST obtain AI for a job by job name only, never by naming a concrete
  provider.
- **FR-002**: For each job the AI layer MUST offer (a) a one-shot request that takes a system
  prompt, a prompt and a schema and returns a result validated against that schema, and (b) a
  conversation that takes a system prompt, accepts one user message per turn and streams the reply
  as text pieces, with an explicit close.
- **FR-003**: There MUST be three providers: Claude through the Claude Code CLI (default),
  Gemini through the Antigravity CLI, and a fake provider used when the app runs in test mode.
- **FR-004**: Every Claude Code CLI call MUST be isolated: print mode, safe mode, no tools (except
  web search and web fetch for the research job), no saved session, slash commands disabled, the
  job's system prompt replacing the default one, the configured model and effort, and the prompt
  sent on standard input, never on the command line. One-shot calls MUST request JSON output with
  the schema; conversations MUST use streaming input and output with partial messages.
- **FR-005**: Every Antigravity CLI call MUST be locked down: a fresh, empty, private temporary
  folder per request (per conversation for a conversation), removed afterwards however the call
  ends; sandbox on; slash commands disabled; per-call settings that deny command, file read, file
  write, URL read, URL execute, download and MCP tools; prompt and system instructions on standard
  input only; streaming JSON in and out; the schema for one-shot calls. A fixed set of forbidden
  flags (those that add folders, skip permissions, resume conversations, pick agents or projects,
  change mode, set their own print timeout, or write log files) MUST never be passed.
- **FR-006**: The Antigravity CLI MUST be called with the configured model family and effort as
  `--model` and `--effort`; the pair corresponds to an entry the CLI lists (`<model>-<effort>`). A
  request whose pair is not listed or that the CLI refuses MUST fail as "model not
  offered" without trying another model. For a conversation, the system prompt MUST travel in an
  instructions block at the start of the first message, after a fixed text-only preamble.
- **FR-007**: Any tool use reported by the Antigravity CLI, or an answer from a model other than
  the one requested, MUST end the request as an unreadable answer.
- **FR-008**: Failures MUST be typed and carry a plain user-facing message naming the provider and
  a next step: not installed, not signed in, usage limit (quota or rate limit), model not offered,
  timed out, unreadable answer (including schema mismatch), crashed (process ended without a
  result or with an error). The app MUST NOT fall back to another provider or model.
- **FR-009**: Every CLI process MUST be stopped when its time limit passes (Test 60 s, one-shot
  request 180 s, conversation turn 120 s, status check 10 s; a caller may pass a shorter limit) or
  when its caller stops reading; the environment passed to it MUST drop variables that could switch it to API-key
  billing. The app MUST NOT store any credentials.
- **FR-010**: The fake provider MUST answer one-shot requests and conversation turns from scripts
  (per job), be able to produce each failure type, and record what it was asked, so tests and E2E
  can assert on it.

**Configuration and prompts**

- **FR-011**: The repository MUST ship `config/ai.yaml` with the documented defaults (every job
  Claude, `claude-opus-5-5`; effort interviewer low, coach medium, grader high, planner high,
  extraction low, research medium) and comments explaining the options.
- **FR-012**: The person's changes MUST be saved to a personal AI settings file, `ai.yaml` in the
  same folder as the app config file, that overrides the defaults job by job; jobs not in it keep
  the defaults. The app MUST NOT write `config/ai.yaml`. Comments and unknown keys in the personal
  file MUST be kept when the app rewrites it, and the write MUST be atomic.
- **FR-013**: Both files MUST be validated when read; problems MUST name the file and the field
  (for example `jobs.research.provider`), and the affected job MUST use the default. Gemini for the
  research job MUST be rejected with the reason.
- **FR-014**: Prompts MUST be Markdown files in `prompts/` with front matter naming the job (or
  `system`), a description and the variables the body uses; a loader MUST validate them (missing
  fields, unknown job, a variable used in the body but not declared or declared but not given)
  with errors that name the file and field, and fill the variables in. The repository MUST ship
  `prompts/system/test.md`, the tiny prompt used by the Test button.

**Status and Settings screen**

- **FR-015**: The app MUST check each CLI's presence, version and sign-in state without making a
  model call (for Claude: its auth status; for Antigravity: its usage report and model list). The
  result MUST be kept in memory and reused until the person presses "Refresh status" or the app
  restarts.
- **FR-016**: The Settings "AI, per job" box MUST show the two CLI status lines, a table with the
  six job rows (labels Interviewer, Coach and plan, Grader, Planner, Import and extraction,
  Company research) with Provider, Model and Effort selects, a Status cell and a Test button, and
  two placeholder rows (Speech to text, Voices) marked "later (M5)".
- **FR-017**: The Model select MUST list Opus 5.5, Sonnet 5.5, Haiku 5.5 and Fable 5.2 for Claude
  (plus the configured model when it is not one of them) and, for Gemini, the model families the
  Antigravity CLI lists; the Effort select MUST list low, medium, high, xhigh and max for Claude and
  the efforts the CLI lists for the chosen Gemini model.
- **FR-018**: Changing any select MUST save that job's provider, model and effort at once and
  announce the result in a status message; switching provider MUST preselect that provider's
  default model and the effort closest to the job's default.
- **FR-019**: The Company research row MUST show Gemini (agy) disabled with its reason; Gemini MUST
  be disabled in every row, with the reason, when the Antigravity CLI lists no models.
- **FR-020**: The Status cell MUST show "ready" when the job's CLI is installed and signed in (and
  for Gemini, the model and effort are listed), otherwise the typed reason; after a test it MUST
  show the test outcome and its duration.
- **FR-021**: The Test button MUST run one tiny one-shot request with `prompts/system/test.md`
  through the job's provider, model and effort with a short time limit, and show the outcome in
  that row; "Test all" MUST test every job one at a time. Only Test and Test all may spend a model
  call.
- **FR-022**: The box MUST state what leaves the machine: cloud jobs send transcripts, role and
  plan data to the chosen provider (Anthropic for Claude, Google for Gemini), never audio; if a
  provider fails, the app says so and never switches provider on its own.
- **FR-023**: When the app runs in test mode (fake provider), every job MUST use the fake provider
  whatever the config says, the AI box MUST say "Test mode: AI calls use the fake provider",
  status checks MUST report scripted fake CLI states (installed, signed in, a scripted Gemini
  model list), and tests MUST go to the fake provider; no CLI is started. Saving still writes the
  personal AI settings file.
- **FR-024**: The AI box MUST be usable by keyboard and screen reader (every select labelled with
  its job, status changes announced, disabled options explained) and at 360 px width.

**Tooling**

- **FR-025**: No test in the full suite may start `claude` or `agy`; the CLI adapters MUST be tested
  through a process seam with recorded output. An opt-in live check (`npm run smoke:ai`), outside
  the full suite, MAY make one tiny real call per installed CLI.

### Key Entities

- **AI job**: one of interviewer, coach, grader, planner, extraction, research; has a label for
  Settings and default provider, model and effort.
- **Job setting**: provider (claude, antigravity), model, effort for one job; comes from the
  repository defaults, overridden by the personal file.
- **Provider status**: for one CLI, whether it is installed, its version, whether it is signed in,
  the models it offers (Gemini), a plain message, and when it was checked.
- **Test result**: for one job, the outcome (works or a failure type), its message and how long it
  took.
- **AI failure**: a failure type, the provider, a plain user message, and a technical detail for
  logs.
- **Prompt file**: id (from its path), job, description, declared variables, body.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Opening Settings shows every job's provider, model, effort and status within 2
  seconds on a computer where both CLIs are installed, without spending any model usage.
- **SC-002**: A change to any job's provider, model or effort is saved and visible after a restart
  in 100% of attempts, with no other job's setting changed.
- **SC-003**: Every failure type listed in FR-008 has a plain message that names the provider and a
  next step, verified by a test per type.
- **SC-004**: Zero tests in the full suite start a real CLI; the full suite still finishes in under
  5 minutes.
- **SC-005**: The Antigravity command line never contains the prompt or any forbidden flag, and
  each request's folder no longer exists after the request, verified by tests.

## Assumptions

- The person installs and signs in to the CLIs themselves; the app only detects and reports.
- The Claude model list (Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2) is fixed in the app for v1;
  Gemini models are read from the Antigravity CLI at runtime.
- No interview, grading, coach, planner, extraction or research feature uses the AI layer yet; the
  real prompts for those jobs arrive with their features (006 onward).
- Speech to text and voices (M5) and the Voice and Privacy boxes of the Settings wireframe are out
  of scope.
- The research job's Gemini option stays disabled in v1 (D-009).
- The app config file location rules from feature 001 (D-010) apply to the personal AI settings
  file as well.
