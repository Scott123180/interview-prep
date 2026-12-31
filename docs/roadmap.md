# Roadmap

The orchestrator (`/orchestrate`) owns this file. It works through the milestones in order, runs
each feature through the speckit workflow, and stops at each milestone **gate** for your review.

**Feature status:** `todo` → `building` → `done` (or `blocked`)
**Milestone status:** `todo` → `in-progress` → `awaiting-review` → `approved`

Each feature becomes one spec under `specs/NNN-<slug>/`. "Screens" are wireframe hashes in
`docs/wireframes/index.html`. Their numbered notes are the screen requirements, and
`docs/wireframes/README.md` has the cross-screen decisions and the library layout.

---

## M0 — Groundwork · status: approved

Constitution, architecture, roadmap, orchestrator. No app code.
**Gate:** you review `.specify/memory/constitution.md`, `docs/architecture.md`, this roadmap, and
`.claude/skills/orchestrate/`.

## M1 — Foundation and question bank · status: approved

**Outcome:** the app launches locally. You can browse, search, add, edit and import questions,
and everything is plain files.

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 001 | app-shell | Workspaces, Hono server and Vite app, app navigation and empty screens per the wireframes, design tokens, library folder setting, test tooling (`test:changed`, `test:all` with the 5-minute budget, headless Playwright, `screenshots`), lint and typecheck | flow, app-settings (library only) | done (suite 6.1 s) |
| 002 | content-library | File schemas (question, taxonomy, scale, rubric, persona, collection) with zod; loader, watcher and in-memory index; merge of built-in and user content; validation errors that name file and field; seed content: taxonomy, level scale, about 40 starter questions across all categories | — | done (suite 6.7 s) |
| 003 | question-bank | Categories and subcategories, collections (hand-made, plus smart "never practiced"), search, list with breadcrumb, question detail, add and edit question (writes the file) | question-bank, question | done (suite 10.5 s) |
| 004 | question-import | Import .md, .yaml, .json and .csv files or a folder; review step (editable category, normalized-text duplicate detection, errors listed); writes files and creates a collection for the batch | import | done (suite 11.2 s) |

## M2 — AI providers and the first mock interview · status: approved

**Outcome:** a typed mock interview with an AI interviewer, graded with a rubric, kept in history.

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 005 | llm-providers | `LlmProvider` interface, `ClaudeCliProvider` (`claude -p`) and `AntigravityCliProvider` (`agy -p`, Gemini, locked down as in open-language), each one-shot with JSON schema plus streaming sessions, `FakeProvider`, `config/ai.yaml` per-job provider, model and effort, prompts as files, Settings provider table with status and test button, typed failures, no fallback | app-settings | done (suite 12.6 s) |
| 006 | text-mock-interview | Practice "All options" tab (type, level, persona, question source, length, feedback timing), live behavioral and open-ended session by typing (streamed interviewer, follow-ups, scratchpad, STAR tracker), session saved as Markdown | setup, live-behavioral | done (suite 13.5 s) |
| 007 | feedback-report | Grading against rubric files (structured output), hiring signal, per-question review with highlights, stronger outline from your own answer, next steps, retry | feedback | done (suite 14.5 s) |
| 008 | history | Sessions list grouped by week, filters, transcript search, session detail, compare attempts on a question | history (Sessions tab), question (attempts) | done (suite 15.5 s) |

## M3 — Roles and context · status: approved

**Outcome:** you track several roles, each with its own level and process, fed by pasted emails
and dropped files.

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 009 | roles-pipeline | Role files, Roles board with stages, role detail (Overview and Timeline), level scale calibration (AI-suggested with evidence, user-confirmed) | roles, role | done (suite 17 s) |
| 010 | context-inbox | Drop, paste and watch folder; AI extraction into suggestions; apply or dismiss with a change log; new role from a job description; questions extracted from pasted text (completes import) | context-inbox, import | done (suite 18.6 s) |
| 011 | practice-for-role | Mock tailored to a role: confirmed level, job description themes, rounds; "Practice for" option in Practice | setup, role (Prep tab) | done (suite 19.3 s) |

## M4 — Coach and the layered plan · status: approved

**Outcome:** a guide. The coach builds and adapts a plan across your roles and tells you what to
do today.

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 012 | prep-plan | Getting started intake, plan generation (foundation plus role overlays), plan screen with capacity, layer filter, the "what changed" log with undo, plan rules | plan-intake, plan | done (suite 21.3 s) |
| 013 | today-and-picks | Today screen, coach's pick with reasons, Practice "Coach's pick" tab, readiness by role and round | today, setup | done (suite 22.4 s) |
| 014 | replan | Behind-schedule detection and the four re-plan options with a preview | catch-up | done (suite 23.6 s) |
| 015 | coach-chat | Coach modes (ask, check-in, debrief, prep a question), plan-change proposals with Apply, context toggles | coach | done (suite 26.7 s) |

## M5 — Voice · status: approved

**Outcome:** you answer out loud, the interviewer speaks, and the coach reads feedback aloud.

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 016 | voice-answers | STT interface plus local sidecar (faster-whisper, reusing `~/git/speech-to-text`), push-to-talk then review then send, hands-free mode, delivery metrics (fillers, pace, length) | live-behavioral | done (suite 26.7 s) |
| 017 | spoken-voice | TTS interface (Piper sidecar), interviewer and coach voices, spoken feedback, audio replay in History, privacy settings | live-behavioral, feedback, history, app-settings | done (suite 28.6 s) |

## M6 — Research and stories · status: approved

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 018 | company-research | Research agents (CLI with WebSearch and WebFetch), cited and dated briefs per role, values added to grading, persona from research, reported questions collected into a role collection marked unverified | role (Research tab) | done (suite 29.8 s) |
| 019 | story-bank | STAR stories as files, coverage matrix, story candidates from the inbox, rehearse a story | story-bank | done (suite 32.6 s) |

## M7 — System design and coding rounds · status: approved

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 020 | system-design-round | Phase tracker, notes, Excalidraw diagram serialized to text for the interviewer and grader, design rubric | live-system-design | done (suite 33.8 s) |
| 021 | coding-round | CodeMirror editor, local sandboxed test runner, hint ladder, silence nudge | live-coding | done (suite 35.7 s) |

## M8 — Trends, full loop, offers · status: approved

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 022 | trends | History Trends tab, readiness model, delivery trends | history (Trends tab) | done (suite 35.7 s) |
| 023 | full-loop | Multi-round sessions, as a role's real loop | setup | done (suite 37.0 s) |
| 024 | offers | Offers comparison, priorities, negotiation coach (drafts, role-play) | offers | done (suite 38.3 s) |

## M9 — Polish · status: approved

**Outcome:** rough edges from using the app are smoothed. Items are collected from your feedback
(rows with source `M9 input` in `docs/decisions.md`) until you run `/orchestrate`.

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 025 | settings-polish | Settings: the AI-per-job table fits without a horizontal scroll bar at normal widths; each Test button says what it tests and what passed; Restore defaults for the AI-per-job table (and other settings sections where it makes sense); explain or remove speech to text's Restart; download progress for the speech model; English-only voices (none from other languages in Settings, setup or downloads); picking a voice downloads it itself, with progress, instead of a separate download step | app-settings, setup | done (suite 39.6 s) |
| 026 | live-answer-polish | Live behavioral screen: show only the input for the chosen answer mode (push to talk, hands free or typing), not a voice panel plus a typed box; fix "Words in this answer: 0"; make clear whether the delivery card is the current or the last answer; time to start answering (from the question to pressing record or typing) as a delivery metric in timed sessions, in the report and Trends; investigate and fix the intermittent "The Claude Code CLI sent an answer the app couldn't use" on a behavioral grade (seen on Dec 30, the retry graded fine) | live-behavioral, feedback, history (Trends tab) | done (suite 39.9 s) |
| 027 | coach-dictation | Dictate to the coach with push to talk or hands free (reusing 016's speech to text), typing still available | coach | done (suite 40.4 s) |
| 028 | small-talk | Optional small-talk warm-up at the start of a mock interview, as in real interviews, with its own rating in the report | setup, live-behavioral, feedback | done (suite 41.3 s) |
| 029 | live-feedback-and-hints | The two feedback timings shown as unavailable today: "After each answer" (a short graded note after each answer) and "Live coach hints" (the wireframe's coach panel during an answer, suggesting a story from the story bank and nudging; "Ask the coach for a hint" on request; hints used are noted in the report) | setup, live-behavioral, feedback | done (suite 42.7 s) |
| 030 | history-polish | Coach conversations in History: listed, searchable, with a "Coach chats" filter; sessions grouped by plan week with plan tags (wireframe history notes; left out in D-104) | history | done (suite 44.5 s) |
| 031 | test-reliability | A fixed clock for the screenshot run, so fixture dates stop going stale (D-407); find and fix the one-off Vitest failure of D-376 | — | done (suite 44.8 s) |

## M10 — Content and coding · status: approved

**Outcome:** a much bigger, sourced question bank and coding problem set, and code that runs in
containers in many languages. The milestone ends with a wireframe for the new coding screen for
your review.

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 032 | question-bank-expansion | Research-backed growth of the built-in bank: questions interviewers like to ask, from engineering and hiring blogs and hiring and management books, each with why it is asked and what a strong answer shows, cited, written in our own words (no copied text), across every category and level, deduplicated against the bank | question-bank, question | done (suite 48.0 s) |
| 033 | container-runner-and-languages | Coding runs in a container (Docker or Podman) instead of on the host: one pinned image per language, no network, CPU, memory, time and output limits, read-only root, a throwaway work folder; Settings shows the container runtime's status like the AI providers. Languages: Python, TypeScript, JavaScript (as its own language), Java, C++, Go and a few other common ones, in the editor and the runner | live-coding, app-settings | done (suite 54.6 s) |
| 034 | coding-problem-expansion | A much bigger set of coding problems with tests, starters for every language, hints and complexity, sourced and written in our own words | question-bank, question | done (suite 60.8 s) |
| 035 | coding-screen-wireframe | Design only: a wireframe update for a less vertical coding screen and a solo problem-solving mode (no interviewer, like LeetCode) next to the interview round, in `docs/wireframes/index.html` with notes. Nothing is built from it until you approve it at the gate | live-coding, setup | done (design only; suite 61.6 s) |

## M11 — Coding practice mode · status: approved

**Outcome:** the coding screen and solo practice mode from the wireframe approved at the M10 gate.

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 036 | coding-practice-mode | Build the approved wireframe: the reworked coding screen and the solo problem-solving mode next to the interview round | live-coding, setup, question | done (suite 64.1 s) |

## M12 — System design workspace and loose ends · status: awaiting-review

**Outcome:** the system design round fits one window like the coding round, and the known gaps
left from M10 and M11 are closed.

| # | Feature | Scope | Screens | Status |
|---|---------|-------|---------|--------|
| 037 | system-design-workspace | Put the system design round on 036's one-window workspace (your M10 gate answer 6, D-558): a header that measures itself (headerFit), the interviewer docked under the problem with the compact voice row, diagram and notes filling the right side, no page scroll, the narrow tab bar with the answer box pinned. Update the `live-system-design` wireframe and its notes first, in the same feature | live-system-design | done (suite 64.2 s) |
| 038 | known-gaps | The known gaps from the M10 and M11 gates: a Go solution whose top-level name matches one of the harness's imports fails to compile; the import keywords `exec` and `grow` put some imported prompts in the wrong category; find and fix the one-off `live-answer-note` screenshot failure (the answer box kept detaching) | live-coding, import | done (suite 64.5 s) |
