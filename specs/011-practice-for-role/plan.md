# Implementation Plan: Practice for a role

**Branch**: `011-practice-for-role` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Practice learns about roles. A practice setup can carry `role: { slug, round? }`. The practice
service reads the role through the roles module's public `get`, refuses archived, closed or
missing roles (422 field `role`), orders the planned questions by a deterministic theme score
over the role's confirmed themes, renders the interviewer system prompt with a new
`role_context` variable (rendered from `prompts/interviewer/role-context.md`, empty for General),
records `role` and `round` in `session.md`, and, when the session ends with at least one answer,
appends a `practiced` event to the role's timeline through the roles module. The roles module
gains job description themes: `roles/<slug>/themes.yaml` (status, quotes, `extracted_with`,
fingerprint of the job description), one `forJob('extraction').complete` call with prompts
`extraction/themes-system` and `extraction/themes-role`, quotes checked with the shared
`findQuote`, and a save that confirms the person's edited list. History gains a `role` filter
and the role on each entry. The web app gets a "Practice for" choice with a Round select and the
role's preselections, and the role page's Prep tab (themes card, upcoming rounds with "Practice
this round", recent sessions, readiness placeholder). Round names map to types and personas
through new optional `rounds` word lists in `taxonomy.yaml` and persona files.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22+, ESM

**Primary Dependencies**: existing only (Hono, zod 4, yaml 2, React 19, react-router,
`node:crypto` for the job description fingerprint)

**Storage**: library `roles/<slug>/themes.yaml` (new, rewritten atomically); `session.md` front
matter gains optional `role` and `round`; `timeline.jsonl` gains the `practiced` kind;
`taxonomy.yaml` categories and persona files gain an optional `rounds` list (built-in seeds
updated).

**Testing**: Vitest. Shared: theme file and answer schemas, setup `role`, session front matter
`role`/`round`, `practiced` event, `roundType`/`roundPersona`, phrase matching. Server: theme
score (pure), ordering in `planQuestions`, role-context prompt rendering, practice service with a
role (prompt holds exactly the role context; refusals; front matter; practiced event once, only
with an answer), themes file read/render, extraction (fake provider: kept, dropped, failure
writes nothing), save/confirm, stale fingerprint, history role filter and entry role, routes
in-process. Web: role prefill (pure), Practice for choice in the form, Prep tab states (themes
none / suggested / confirmed / stale / editing / failure; rounds; recent sessions), History role
filter, timeline sentence. E2E (headless, fake provider): `e2e/practice-for-role.spec.ts`, one
journey; the screenshot list gains the Northwind Prep tab.

**Target Platform**: local machine, server on 127.0.0.1

**Project Type**: web application (npm workspaces)

**Performance Goals**: no new hot paths; theme scoring is linear in candidate questions times
themes (hundreds × ≤ 8).

**Constraints**: one AI call per extraction, never automatic; functions ≤ 30 lines except
Complexity Tracking; 360 px; suite well under 300 s

**Scale/Scope**: 2 new routes, 3 changed APIs (sessions, roles detail, history), 1 new file type,
3 prompt files, 1 new web panel, 1 E2E journey

## Constitution Check

| Principle | Gate | Status |
|-----------|------|--------|
| I. Spec-first | spec, clarify (D-152–D-156), plan decisions (D-157–D-163) logged | Pass |
| II. TDD, targeted, fast | tests first per task; fake provider; temp folders; one E2E journey | Pass |
| III. Headless E2E | `e2e/practice-for-role.spec.ts`, seeded temp library, fake provider | Pass |
| IV. Files are truth | themes in `themes.yaml` with a schema and file/field errors; session front matter; timeline line; round words in taxonomy and persona files; prompts are files | Pass |
| V. AI behind interfaces | `forJob('extraction')` with schema; typed failures → 502 `ai_failed`; the screen names provider, model, effort and what is sent; the interviewer gets only role fields and confirmed themes | Pass |
| VI. Suggestions | extracted themes are `suggested` with quotes; only the person's Confirm/Save makes them `confirmed`; only confirmed themes are used | Pass |
| VII. Simple, accessible UI | Prep tab: one primary action per state (Extract themes / Confirm themes / Practice this round); labeled regions; status lines; 360 px | Pass |
| VIII. Small, modular, typed | practice uses roles only through `RoleService.get` and `recordPractice`; history through `list`; web modules do not import each other (roles calls the history API itself) | Pass |
| IX. Light review | analyze, code-review, converge | Pass |

Post-design re-check: no new violations.

## Project Structure

### Documentation (this feature)

```text
specs/011-practice-for-role/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/files.md  contracts/api.md  contracts/ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
├── content.ts            + optional `rounds` on categories and persona front matter
├── contentApi.ts         + `rounds` on TaxonomyWithCounts categories and Persona
├── phrases.ts            new: foldText, startsWord (pure; shared by server scoring and web round matching)
├── roleThemes.ts         new: ThemesFileSchema, ThemeSchema, ThemesAnswerSchema, ThemesInput, RoleThemes, fingerprint rule
├── practiceForRole.ts    new: roundType(name, categories), roundPersona(name, personas), upcomingRounds(role, today)
├── practiceApi.ts        + PracticeSetup.role, SessionView.labels.role
├── sessionFile.ts        + front matter role, round
├── roles.ts              + `practiced` timeline event
├── rolesApi.ts           + RoleDetail.themes, themesIssue, themesStale, extraction
├── historyApi.ts         + query role, entry role/round, options roles
└── index.ts              re-exports
content/taxonomy.yaml     + rounds words per category
content/personas/*.md     + rounds words
prompts/extraction/       + themes-system.md, themes-role.md
prompts/interviewer/      system.md + {{role_context}}; + role-context.md
apps/server/src/
├── roles/
│   ├── themesFile.ts     readThemesText / renderThemesFile / jdFingerprint (pure)
│   ├── themeExtraction.ts  request text, checkThemes (quotes), createThemeExtraction(ai)
│   ├── service.ts        + detail themes; extractThemes, saveThemes, recordPractice
│   └── index.ts          unchanged exports (types)
├── practice/
│   ├── themeScore.ts     themeScore(question, themes, taxonomy) (pure)
│   ├── selection.ts      + theme ordering
│   ├── roleContext.ts    resolveRole(roles, slug, round) → RoleContext; render via prompts
│   ├── interviewerPrompts.ts  + roleContext variable
│   ├── liveSession.ts    + role/round front matter; onEnded hook
│   ├── sessionView.ts    + role/round back into the setup
│   └── service.ts        + roles dependency
├── history/              + role filter, entry role and round, options roles (role names via roles.list)
├── routes/roles.ts       + POST /roles/:slug/themes/extract, PUT /roles/:slug/themes
└── app.ts                roles built before practice and history
apps/web/src/
├── practice/
│   ├── rolePrefill.ts    applyRole(setup, role, options, round) (pure)
│   ├── PracticeFor.tsx   Practice for + Round + level note + privacy line
│   ├── SetupForm.tsx / PracticeScreen.tsx   ?role=&round=; roles loaded
│   └── api.ts            + getRoles, getRole
├── roles/
│   ├── PrepPanel.tsx  ThemesCard.tsx  ThemesEditor.tsx  RoundsCard.tsx  RecentSessions.tsx
│   ├── themesForm.ts     edit state ↔ ThemesInput (pure)
│   ├── format.ts         + practiced sentence
│   ├── TimelinePanel.tsx + link to the session for practiced events
│   └── api.ts            + extractThemes, saveThemes, getRoleSessions
├── history/              + Role select, role on rows
└── styles/base.css       themes list, quotes, rounds list
e2e/fixtures/library/     Northwind themes.yaml (confirmed), one fixture session for Northwind, timeline line
e2e/fixtures/ai-script.yaml  + extraction/themes-system cases
e2e/practice-for-role.spec.ts  one journey
e2e/screenshots/capture.screenshot.ts  + role-prep
docs/architecture.md      practice-for-role paragraph
```

**Structure Decision**: themes live in the roles module (they are role files); the practice
module depends on a narrow `Pick<RoleService, 'get' | 'recordPractice'>`; history on
`Pick<RoleService, 'list'>`. Shared pure helpers (`phrases.ts`, `practiceForRole.ts`) are used
by both server and web so round matching and scoring rules have one implementation.

## Key design points

- **Setup** (shared): `role: { slug: EntityId, round?: string ≤ 80 }` optional. Absent = General.
- **Role resolution** (`practice/roleContext.ts`): `roles.get(slug)`; `not_found` or archived or
  closed → `invalidSetup('role', …)`. Round must be one of the role's rounds by name, else
  refused (the web client never sends an unknown one). Themes = `detail.themes` when status is
  `confirmed`, else none.
- **Theme score** (`practice/themeScore.ts`, research R3): for each confirmed theme, phrases =
  folded name + keywords; best of 3 (a phrase starts a word in a tag), 2 (in the subcategory's
  name, id or keywords), 1 (in title or text), 0; summed. `planQuestions` sorts the shuffled
  candidates by (score desc, practiced asc); stable sort keeps the shuffle for ties.
- **Role context prompt**: `prompts/interviewer/role-context.md` with variables `company`,
  `title`, `company_level`, `level_name`, `themes`, `round`; rendered by `interviewerPrompts`
  and passed as `role_context` to `system.md`. General passes `''`.
- **Recording**: front matter `role` and `round` written only when set. `fileView` restores them.
  `createLiveSession` gets `onEnded(view)`; the service calls
  `roles.recordPractice(slug, { session, mock: typeName, round })` when the transcript holds an
  answer; errors are logged, never thrown. `recordPractice` appends one line through the roles
  queue without rewriting `role.yaml` (the role is unchanged).
- **Themes** (`roles/themesFile.ts`, `themeExtraction.ts`): see data-model.md. Extract: load the
  role (needs a job description, else 422 field `jobDescription`), one call outside the queue,
  check quotes, keep at most 8, write `themes.yaml` with `status: suggested`, `left_out`, the
  job's setting and the fingerprint; failures 502 `ai_failed`, nothing written. Save: body
  `{ themes: [{ name, keywords, quote? }] }` (1–8); a theme whose name, keywords and quote equal a
  stored AI theme keeps `set_by: ai`, otherwise `set_by: you`; quotes are kept only when they match
  a stored theme's quote; writes `status: confirmed`, `confirmed_at`; extraction metadata is
  kept. Stale = fingerprint differs from `jdFingerprint(role.jobDescription)`.
- **History**: `HistoryQuery.role`; entries carry `role: { id, name } | null` (name = the role's
  company from `roles.list()`, else the slug) and `round`; `options.roles` lists roles present in
  sessions, sorted by name.
- **Web prefill** (`practice/rolePrefill.ts`): `applyRole(setup, role, options, round)` returns
  the new setup: level (mapped id when on the scale, else keep when on the role's track, else the
  track's first level), type (`roundType` of the round when available), persona and pushback
  (`roundPersona`), `role: { slug, round }`. Choosing "General" removes `role` only.
- **Prep tab**: Themes card (states in contracts/ui.md), Upcoming rounds (`upcomingRounds`:
  not done, date ≥ today or undated, dated first by date), Recent sessions
  (`GET /api/history?role=<slug>`, first five), Readiness placeholder.

## Plan decisions (logged in docs/decisions.md)

- D-157: themes are a separate file `roles/<slug>/themes.yaml` owned by the roles module, read
  with the role detail; the fingerprint is the first 16 hex characters of the SHA-256 of the
  trimmed job description.
- D-158: theme extraction uses its own prompt pair (`extraction/themes-system`,
  `extraction/themes-role`) under the `extraction` job; up to 8 themes, 1–6 keywords each; themes
  whose quote is not found are dropped and counted (`left_out`); an answer with no theme left is
  `invalid_output`.
- D-159: the theme score formula (research R3) and its tie order: score, then never practiced,
  then the existing shuffle.
- D-160: `practiced` timeline events are appended without rewriting `role.yaml`; the event holds
  `session`, `mock` (the type's name) and `round`.
- D-161: the interviewer role context is a prompt file (`interviewer/role-context.md`) rendered
  into a `role_context` variable of `interviewer/system.md`; it holds company, title, the
  company's level name, the session's level, confirmed themes and the round; nothing else.
- D-162: `RoleDetail` gains `themes`, `themesIssue`, `themesStale` and `extraction` (the job's
  setting for the privacy line); History entries gain `role` and `round`.
- D-163: round words (`rounds`) are optional lists on taxonomy categories and persona files; seeds
  get words for screens, values rounds, design and coding rounds, and interviewer kinds.

## Complexity Tracking

| Deviation | Why | Simpler alternative rejected because |
|-----------|-----|--------------------------------------|
| `createRoleService`, `createPracticeService` and `createLiveSession` closures grow past 30 lines | They hold shared state (queues, live sessions, AI jobs) used by inner functions that stay ≤ 30 lines | Free functions would thread the state through every call |
