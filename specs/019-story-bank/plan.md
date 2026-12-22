# Implementation Plan: Story bank

**Branch**: `019-story-bank` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

A new server module `apps/server/src/stories/` owns `stories/<slug>.md` in the library: YAML front
matter for the structured fields and four `##` sections for Situation, Task, Action and Result
(D-302). A stat-checked index (the roles pattern, D-125) re-reads only changed files on every
request, so hand edits show at once; invalid files are reported with file and field. Writes go
through one queue, `writeFileAtomic` and `writableLibrary` (003). No seed stories (D-303).

Pure logic lives in `packages/shared/src/stories.ts` so the server and the browser compute the same
thing: the story schemas, the body parser and renderer, `storyFit` and `coverageOf` (D-305), the
competency list (behavioral and people-management subcategories, then active roles' values), the
length/clarity hint, the rehearsal key points and the feedback prefill (D-304). The browser
recomputes the matrix for the active filters; the server uses the same functions for picks, the
question's "Stories that fit" and coach context.

Rehearsal reuses 006 and 007 end to end (D-307): `POST /api/stories/:slug/rehearse` builds a
`PracticeSetup` (one question chosen in code, the story's competency first, never practiced first)
with a new optional `story: { slug }`, and calls `practice.create`. The session file records
`story:`; the interviewer system prompt gets a `story_context` block (`prompts/interviewer/story-context.md`);
the live screen shows "Rehearsing: <title>". When the session ends with an answer, practice calls
`stories.markRehearsed` (like 011's role timeline). Grading reads the story through an injected
lookup (like 018's `roleValues`), adds a `story` variable to `prompts/grader/session.md`, and the
grade schema gains optional `storyPoints` (landed/missed per numbered key point). `checkGrade`'s
companion `checkStoryPoints` fills unjudged points as `null`. The report stores
`story: { slug, title, points }`; the feedback screen shows a Rehearsal panel (key points, length
against 300 words / two minutes, the delivery card for voice) with "Set strength to N" (D-306).

Candidates: "Save as story" on each per-question review links to `/story-bank/new?session=&question=`;
the editor loads `GET /api/stories/draft`, which maps the report's outline to STAR in code. The
inbox gains a `story-candidate` suggestion kind (schema, prompt text, `competencies` variable);
Apply calls `stories.createDraft` and logs a change line with `story` and the written `updated`
time; Undo calls `stories.removeDraft`, refused when the file's `updated` has changed.

Integrations: question detail "Stories that fit" (`GET /api/stories/fit?question=`), coach
`stories` source (on by default in ask and check-in, 3,000-character budget), plan items gain an
optional `story` id and story items link to the bank or the story, picks gain a `story` source
(stale story and coverage gap) scored with named parts (base 25, `stale`, `gap`) and a `start` path.

## Technical Context

**Language/Version**: TypeScript strict, Node.js ≥ 22 (25 on the machine)

**Primary Dependencies**: Hono, React + React Router, zod, gray-matter (through `parseFrontMatter`),
yaml — all already in the workspace; no new dependency

**Storage**: Markdown files with YAML front matter in the library (`stories/`), plus additions to
existing files: session front matter `story`, feedback front matter `story`, inbox change lines
`story`, plan items `story`, coach conversation `sources.stories`

**Testing**: Vitest (shared pure functions, server modules with temp folders and `app.request`,
web components with the fake API), Playwright headless (two journeys), FakeProvider fixtures

**Target Platform**: local web app (127.0.0.1)

**Project Type**: web application (npm workspaces: apps/server, apps/web, packages/shared)

**Performance Goals**: bank view under 100 ms for 200 stories (stat-checked index, pure matrix)

**Constraints**: no AI call for prefill, matrix, fit or rehearsal question choice; the only new AI
use is inside existing calls (inbox extraction, grading); full suite under 300 s

**Scale/Scope**: tens of stories; 12 base competencies plus a few values per active role

## Constitution Check

| Principle | Check |
|-----------|-------|
| I Spec-first | specify → clarify (D-302–D-306) → plan → tasks → analyze → implement → converge → review |
| II TDD, fast | Tests first per phase; pure logic in shared is unit tested; two E2E journeys only; FakeProvider |
| III Headless E2E | Both journeys headless against the fake provider and the temp library |
| IV Files | Stories are Markdown + YAML in `stories/`; index rebuilt from files; schema at load naming file and field; prompts in `prompts/` |
| V Providers | No new job; story candidates ride the `extraction` call, rehearsal feedback rides the `grader` call; inbox personal documents never go to research |
| VI Suggestions | Prefill and inbox candidates write nothing until Save/Apply; inbox Apply has Undo in the change log; strength changes only on press |
| VII UI | One primary action per screen (New story; Save; Rehearse on a saved story), labels, keyboard, 360 px (matrix scrolls inside its card) |
| VIII Modules | `stories/` exposes `index.ts`; practice, feedback, inbox, picks, coach, plan get narrow `Pick<StoryService, …>` deps; web `stories/` exports screens and `StoriesThatFit` |
| IX Review | analyze, code-review, converge |

Gate: passes. Post-design re-check: passes (two justified items under Complexity Tracking).

## Project Structure

### Documentation (this feature)

```text
specs/019-story-bank/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
├── checklists/requirements.md
└── contracts/  files.md  api.md  ui.md
```

### Source Code (repository root)

```text
packages/shared/src/
  stories.ts (+ test)          schemas, body parse/render, fit, coverage, competencies, hint, key points, prefill
  storiesApi.ts (+ test)       API view schemas
  practiceApi.ts               PracticeSetup.story, SessionView.labels.story
  sessionFile.ts               front matter `story`
  feedback.ts                  GradeSchema.storyPoints, report `story`
  inbox.ts / inboxApi.ts       kind `story-candidate`
  coach.ts                     sources.stories
  plan.ts / planApi.ts         item `story`
  picks.ts                     source `story`, parts `stale`/`gap`, PickView.start
apps/server/src/stories/
  index.ts  storyFile.ts  storyIndex.ts  service.ts  rehearsal.ts  testing.ts  (+ tests)
apps/server/src/routes/stories.ts (+ test)
apps/server/src/practice/      story setup check, story context, markRehearsed on end
apps/server/src/feedback/      story lookup, key points prompt section, checkStoryPoints
apps/server/src/inbox/         story-candidate apply/undo, competencies in the request
apps/server/src/history/facts.ts  `story`
apps/server/src/picks/         story candidates and parts
apps/server/src/coach/         stories source and section
apps/server/src/plan/          item `story` passes through
prompts/interviewer/story-context.md, system.md (story_context); prompts/grader/session.md, system.md;
prompts/extraction/inbox-system.md, inbox-item.md (competencies)
apps/web/src/stories/
  StoryBankScreen.tsx  CoverageMatrix.tsx  StoryFilters.tsx  StoryList.tsx
  StoryScreen.tsx  StoryForm.tsx  StoryHint.tsx  StoriesThatFit.tsx  api.ts  filters.ts  index.ts (+ tests)
apps/web/src/feedback/          Save as story link, RehearsalPanel.tsx
apps/web/src/inbox/             story-candidate row
apps/web/src/coach/             Story bank toggle
apps/web/src/plan/              story item link
apps/web/src/picks/             start path
apps/web/src/practice/          "Rehearsing" banner
apps/web/src/questionBank/      Stories that fit card
e2e/story-bank.spec.ts  e2e/story-inbox.spec.ts  e2e/fixtures/story-library/  e2e/screenshots/screens.ts
```

**Structure Decision**: the existing web-application layout; one new server module and one new
web module, following the roles/inbox patterns.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|------|------------|--------------------------------------|
| Stories created before practice, history read through a late-bound `facts` getter in `app.ts` | Practice needs stories (setup check, last rehearsed) and the story view needs history (rehearsal count, last score), which needs practice | Passing history into stories at construction is a cycle; computing stats in the route would put logic in routes |
| `PickView.start` (a path) beside `practice` | A story pick opens the story, not Practice | Encoding the story in Practice's query would need Practice to redirect, adding a hidden route |
