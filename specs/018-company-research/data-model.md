# Data model: Company research (018)

Shared zod schemas in `packages/shared/src/research.ts` unless noted. API keys are camelCase,
file keys snake_case (D-031).

## Constants

- `RESEARCH_SECTIONS = ['products', 'culture', 'values', 'interviews', 'news']` with labels
  "Products and strategy", "Engineering culture and stack", "Values and leadership", "Interview
  reports", "Recent news".
- `SUGGESTION_KINDS = ['values', 'persona', 'questions', 'level', 'process']`.
- `SUGGESTION_STATES = ['pending', 'accepted', 'dismissed']`.
- `SUGGESTION_ACTIONS = ['accept', 'dismiss', 'restore', 'remove']`.
- `STALE_AFTER_DAYS = 30`, `RESEARCH_TIMEOUT_MS = 900_000` (server).
- `VALUES_TYPES = ['behavioral', 'people-management']` (types graded with company values).
- Limits: 8 findings per section, 8 values, 25 questions, finding text 400, value name 80,
  value description 300, persona name 60, persona description 2,000, hint 400, source title 200,
  URL 2,000, `published` 40.

## ResearchAnswer (AI structured output; job `research`)

| Field | Type |
|-------|------|
| `sections` | `[{ id: section id, findings: [Finding] }]` |
| `values` | `[{ name, description, sources: [Source] }]` |
| `persona` | `{ name, pushback: low/medium/high, description, rounds: string[], sources }` or null |
| `questions` | `[{ text, category: string or null, sources }]` |
| `level_hint`, `process_hint` | `{ text, sources }` or null |

`Finding = { text, sources: [Source] }`, `Source = { url, title, published: string or null }`.
Strings are unchecked in the schema; the checker (research R3) trims, cuts to the limits, keeps
only `http(s)` URLs, drops items without a usable source and counts them, numbers sources.

## Brief (file front matter → API `Brief`)

| File key | API key | Rule |
|----------|---------|------|
| `company`, `title` | same | text, what was researched |
| `generated_at` | `generatedAt` | ISO datetime |
| `ai` | `ai` | `{ provider, model, effort }` (AiUsed) |
| `dropped` | `dropped` | int ≥ 0: findings and suggestion items left out for lacking a source |
| `sources` | `sources` | `[{ n, url, title, accessed: YYYY-MM-DD, published? }]`, `n` = 1..k unique |
| `sections` | `sections` | `[{ id, findings: [{ text, sources: [n] }] }]`, each id at most once |
| `suggestions.values` | `suggestions.values` | `{ state, items: [{ name, description, sources: [n] }] }` |
| `suggestions.persona` | `suggestions.persona` | `{ state, name, pushback, description, rounds, sources, file? }` |
| `suggestions.questions` | `suggestions.questions` | `{ state, items: [{ text, category?, sources }], collection? }` |
| `suggestions.level` / `.process` | same | `{ state, text, sources }` |

Every `sources: [n]` must name an `n` in `sources` (issue: `sections.0.findings.2.sources.0`).
Each finding and suggestion item has ≥ 1 source. Missing suggestions are absent (API: null).

API extras on `Brief`: `file` (absolute path), `ageDays` (whole local days since `generatedAt`),
`stale` (`ageDays > 30`).

## ResearchView (GET /api/roles/:slug/research)

| Field | Type |
|-------|------|
| `slug`, `company` | the role now |
| `state` | `none` (no brief file) · `ready` · `invalid` |
| `brief` | Brief or null |
| `issue` | FileIssue or null (when invalid) |
| `running` | `{ startedAt }` or null |
| `failure` | TurnFailure or null (the last failed run, until the next run) |
| `research` | AiUsed — the research job's provider, model and effort now |
| `folder` | `roles/<slug>/research/` (relative, for the privacy line) |
| `values` | the role's accepted values (CompanyValue[]) |

`ResearchEvent` (NDJSON): `{ type: 'started', startedAt }` · `{ type: 'done', research }` ·
`{ type: 'failure', failure, research }`.

## Suggestion transitions

| Kind | accept | dismiss | restore | remove |
|------|--------|---------|---------|--------|
| values | pending → accepted; role `values` = items | pending → dismissed | dismissed → pending | accepted → pending; role `values` cleared |
| persona | pending → accepted; persona file written, `file` set | pending → dismissed | dismissed → pending | — |
| questions | via review confirm only: pending → accepted, `collection` set | pending → dismissed | dismissed → pending | — |
| level, process | — | pending → dismissed | dismissed → pending | — |

Any other combination → 409 `not_pending` ("This suggestion is not waiting for that."). Each
transition appends one `research` timeline event.

## CompanyValue (role.yaml `values`, API `Role.values`)

`{ name: text ≤ 80, description?: text ≤ 300, sources: [url] (1–6) }`, at most 12. Accepting
replaces the whole list.

## Timeline events (packages/shared/src/roles.ts)

- `{ at, kind: 'researched', sources: int ≥ 0, file: "<date>-brief.md" }`
- `{ at, kind: 'research', action: accepted|dismissed|restored|removed, finding: SuggestionKind,
  text: ≤ 2,000 }`

## Question front matter (content.ts)

- `source` adds `research`.
- `verified?: boolean` (false = unverified), `source_url?: http(s) URL`. API `Question.verified?`,
  `Question.sourceUrl?` (also on `QuestionSummary`).

## Persona front matter (content.ts)

- `source?: 'research'`, `role?: entity id`, `sources?: [http(s) URL]`. API `Persona.source?`,
  `Persona.role?`, `Persona.sources?`.

## Feedback report (feedback.ts)

- `values?: { company: text, names: [text] (≥ 1) }` — the company values the session was graded
  with.
