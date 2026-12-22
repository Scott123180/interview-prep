# Implementation Plan: Company research

**Branch**: `018-company-research` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

A new server module `apps/server/src/research/` owns company research. One `research` job call
(through `ai.forJob('research')`, so `ClaudeCliProvider` runs with `--tools WebSearch,WebFetch
--allowedTools WebSearch,WebFetch` plus the usual isolation; the argv builder already exists and
gains an exact-tools test) returns a structured answer (zod schema → `--json-schema`). The app
checks it (web addresses only, findings and suggestions without a usable source are dropped and
counted, sources numbered and de-duplicated, accessed = the run's local date), and writes
`roles/<slug>/research/<YYYY-MM-DD>-brief.md`: all data in YAML front matter, a readable Markdown
body rendered from it. The newest brief is read and validated on every view (issues name the file
and field). A run is a background task like grading: `POST /api/roles/:slug/research` streams
NDJSON (`started`, then `done` or `failure`), one run per role, a second request joins.

Suggestions live in the brief's front matter with a state (`pending | accepted | dismissed`):

- **values** → accept writes `values:` to `role.yaml` through the role service's write path;
  grading (007) of behavioral and people-management sessions for that role merges a
  `company-values` dimension into the chosen rubric and fills a new `company_values` variable of
  `prompts/grader/session.md`; the report stores `values: { company, names }` and shows it.
- **persona** → accept writes `personas/<role-slug>-<name-slug>.md` (002 format plus `source:
  research`, `role`, `sources`); Practice lists a persona with a `role` only for that role and
  prefers it in the role prefill when the round names no persona; the server refuses it for other
  setups.
- **questions** → "Review questions" opens the existing Import screen with origin `research`
  (`/question-bank/import?research=<slug>`); preview uses the importer's `previewRecords`
  (duplicate check, category guess); confirm goes to `POST /api/roles/:slug/research/questions`,
  which writes the questions with `source: research`, `verified: false`, `source_url` (via the
  writer's batch with extra keys) and creates or extends the hand collection "Reported: <Company>".
  The question bank shows "Unverified" in the list and detail, with the source link on the detail.
- **level** and **process** hints → informational; Dismiss only; shown on the Research tab and
  under the Level and Interview process cards on Overview (which reads the research view).

Timeline gains `researched` and `research` (action + finding + text) events. The web gets a
`roles/research/` folder with the Research tab (empty state, running state, brief, section cards,
suggestion cards, failure), Overview hints, report values line, question bank badge, Import
origin. Opt-in `npm run smoke:research -- "<Company>" ["<title>"]`.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM

**Primary Dependencies**: existing stack only (Hono, zod 4, yaml, gray-matter, React 19). No new
package.

**Storage**: `roles/<slug>/research/<date>-brief.md` (new), `role.yaml` gains `values`,
`timeline.jsonl` gains two kinds, `personas/<role>-<name>.md` gains optional keys, question front
matter gains `verified` and `source_url` and the `research` source, `collections/<id>.yaml`
(existing format). Prompts `prompts/research/system.md` and `prompts/research/company.md`;
`prompts/grader/session.md` gains `company_values`.

**Testing**: Vitest — shared schemas (answer, brief front matter, new question/persona keys,
timeline kinds); research request text (exact fields; no notes/contacts); answer check (missing
citations, malformed URL, de-duplication, all-unsourced failure); brief render/read round trip and
issues; newest-brief choice; suggestion transitions; persona file render and free name; service
with the fake provider (run, join, failure keeps old brief, accept/dismiss/restore/remove,
timeline); routes in-process; Claude argv exact tools; grading merge and grader request; practice
persona refusal; question writer extra keys; web components (Research tab states, suggestion
buttons, citations open in new tab, Overview hints, Unverified badge, report values line, Import
research origin). E2E (headless, fake AI): one journey (research → brief → accept values, persona,
questions → collection with Unverified badges → role practice report shows values). Screenshot:
Research tab with a fixture brief.

**Target Platform**: local web app, server on 127.0.0.1

**Project Type**: web application (npm workspaces)

**Performance Goals**: a run takes minutes (web tools); the UI shows elapsed time. Views read one
small file. Suite stays well under 300 s (one new E2E journey).

**Constraints**: only company, title, track, level name, app level and job description are sent;
the research job alone has tools; no fallback; functions ≤ 30 lines; 360 px; keyboard and screen
reader labels.

**Scale/Scope**: 6 new API routes, 1 changed screen (role: Research tab, Overview hints), 3 touched
screens (Import, question bank list/detail, feedback report), Practice persona filter.

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-281–D-286), plan decisions (D-287–D-296) logged | Pass |
| II. TDD, fast | pure check/render/transition code unit-tested first; fake provider with recorded answers; one E2E journey | Pass |
| III. Headless E2E | journey and screenshot with the fake provider, headless | Pass |
| IV. Files are truth | brief Markdown with validated front matter; role.yaml `values`; persona and question files; collection YAML; prompts are files | Pass |
| V. Behind interfaces | `ai.forJob('research')` only; web tools only for research (argv test); typed failures, no fallback; privacy line states exactly what is sent; no audio or personal data in the request (test) | Pass |
| VI. Suggestions | every finding cited; nothing changes until Accept; dismiss/restore/remove logged on the timeline | Pass |
| VII. Simple UI | one primary action per state (Research this company / Refresh); 360 px; labelled regions | Pass |
| VIII. Small modules | `research/` exposes `index.ts`; imports only public interfaces of roles, questionImport, questionBank, ai, content | Pass |
| IX. Review | analyze, code review, converge | Pass |

Post-design re-check: Pass (no new violations; see Complexity Tracking).

## Project Structure

### Documentation (this feature)

```text
specs/018-company-research/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md
│   ├── files.md
│   └── ui.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── research.ts            # NEW: answer schema, brief front matter, view, events, actions
├── research.test.ts       # NEW
├── content.ts             # question source 'research', verified, source_url; persona source/role/sources
├── contentApi.ts          # Question.verified/sourceUrl; Persona.source/role/sources
├── roles.ts               # RoleFile.values; timeline kinds researched, research
├── rolesApi.ts            # Role.values
└── feedback.ts            # report values (optional)

apps/server/src/research/  # NEW module
├── index.ts               # createResearchService (public)
├── request.ts             # the request text: only the allowed role fields
├── answer.ts              # check the AI answer → brief data (drop unsourced, number sources)
├── briefFile.ts           # render/read/validate the brief file; newest brief
├── suggestions.ts         # state transitions and timeline events
├── personaFile.ts         # persona file text and free file name
├── reported.ts            # reported questions → preview entries, batch items, collection
├── service.ts             # run (background, join), view, act, questions preview/confirm
└── *.test.ts
apps/server/src/routes/research.ts (+ test)
apps/server/src/feedback/companyValues.ts (+ test)   # rubric merge and prompt text
apps/server/src/ai/claude/command.test.ts            # exact web tools for research
prompts/research/system.md, prompts/research/company.md
prompts/grader/session.md                            # + company_values
scripts/smoke-research.ts

apps/web/src/roles/research/  # NEW
├── ResearchPanel.tsx (+ test)   # states: empty, running, failure, brief, invalid
├── BriefSections.tsx            # section cards with citations
├── SuggestionCards.tsx          # values, persona, questions, hints with actions
├── Citations.tsx
├── HintNote.tsx                 # Overview hint under Level / Interview process
├── api.ts, format.ts (+ test), fixtures.ts
apps/web/src/roles/RoleScreen.tsx, OverviewPanel.tsx, format.ts (timeline sentences)
apps/web/src/questionImport/ImportScreen.tsx   # research origin
apps/web/src/questionBank/QuestionList.tsx, QuestionDetailScreen.tsx  # Unverified badge
apps/web/src/feedback/ReportPanels.tsx         # values used
apps/web/src/practice/SetupForm.tsx, rolePrefill.ts  # persona per role

e2e/research.spec.ts (NEW), e2e/fixtures/ai-script.yaml (research answer, grader case),
e2e/fixtures/library/roles/northwind-…/research/2026-11-18-brief.md (fixture brief),
e2e/screenshots/screens.ts (role-research)
```

**Structure Decision**: one new server module and one new web folder, following the existing
module pattern (feature modules expose `index.ts`; routes are thin).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Feedback service gains an optional dependency on the role service (`values` lookup) | Grading must know the role's accepted values at grade time | Copying values into each session file at start would miss values accepted after the session and duplicate role data |
| The Import screen gains a third origin (`research`) | Reuses the existing review step and duplicate detection (spec FR-021) | A second review component would duplicate 004's logic |
