# Data model: Coach chat

All schemas live in `packages/shared/src/coach.ts` unless noted.

## Mode and sources

- `CoachMode` = `ask | check-in | debrief | prep`; labels "Ask anything", "Weekly check-in",
  "Debrief a session", "Prep a question".
- `CoachSources` = `{ plan: boolean; roles: string[] | null; sessions: boolean; inbox: boolean }`.
  `roles: null` = off; a list = on with those role slugs (empty list = on with none ticked, which
  sends nothing). Stories are not a field (unavailable, M6).
- `defaultSources(mode, { activeRoles, sessionRole })` (D-220).
- `CoachSubject` = `{ kind: 'session', id } | { kind: 'question', id } | null` (debrief, prep).

## Proposal block (from the coach)

- `CoachChange` (discriminated on `op`):
  - `drop`: `item` (`i<n>`), `reason?` (≤ 200)
  - `move`: `item`, `week` (int ≥ 1), `day?` (weekday), `reason?`
  - `add`: `week`, `title` (1-120, one line), `kind` (plan kind), `minutes` (5-240), `layer`,
    `category?`, `day?`, `reason?`
  - `hours`: `week`, `hours` (0-60, half hours)
- `CoachProposalBlock` = `{ summary: 1-200 chars; changes: CoachChange[1..12] }`.

## Conversation file (front matter, snake_case)

| Field | Type | Notes |
|---|---|---|
| `mode` | CoachMode | |
| `title` | string 1-120 | the first message, cut at 80 chars |
| `created`, `updated` | ISO | |
| `sources` | `{ plan, roles: string[] \| null, sessions, inbox }` | as last used |
| `ai` | AiUsed | the coach job's setting when the conversation was created |
| `session?` | session id | debrief subject |
| `question?` | question id | prep subject |
| `proposals` | list | see below; default [] |

Proposal entry: `id` (`c<n>`), `message` (index of the coach message, 0-based over all messages),
`summary`, `changes` (CoachChange[]; empty for invalid), `state` (`pending | applied | dismissed |
invalid`), `problem?` (invalid), `change?` (plan change id `p<n>` once applied), `at?` (ISO when
applied or dismissed).

Body: messages `{ who: 'you' | 'coach'; at: ISO; text; stopped?: true }` (contracts/files.md).
`Message.text`: a message you send is 1-4,000 characters after trimming; coach text is not limited.

## Views (API)

- `ConversationSummary`: `id`, `file`, `mode`, `title`, `created`, `updated`, `issue` (FileIssue
  or null; then other fields may be defaults).
- `ConversationView`: summary fields + `sources`, `ai`, `subject` (`{ kind, id, label, missing }`
  or null), `messages`, `proposals: ProposalView[]`, `busy`, `failure` (`TurnFailure` or null),
  `canRetry`.
- `ProposalView`: `id`, `message`, `summary`, `state` (`pending | applied | undone | dismissed |
  invalid | no-plan`), `problem`, `warnings`, `preview` (`PlanDiffView` + `basis`, pending only),
  `change` (id or null).
- `PlanDiffView` (shared `replan.ts`): `label`, `summary`, `changes`, `weeks`, `readiness`,
  `warnings` (014's preview without `option` and `input`); `CoachPreview` = PlanDiffView +
  `basis`.
- `CoachHome` (GET /api/coach): `library`, `coach` (AiUsed), `conversations`, `roles` (active roles
  `{ slug, name }`), `sessions` (newest 20 finished sessions `{ id, label }`), `hasPlan`.
- `ContextSummary`: `parts: { id: 'subject' | 'plan' | 'roles' | 'sessions' | 'inbox' | 'stories';
  label; on; available; detail; left }[]`, `line` (one plain sentence), `chars`, `unchanged`
  (bool), `text` (exact context text, '' when nothing), `ai`.
- `CoachEvent` (NDJSON): `{ type: 'conversation', conversation }` (first, after the message is
  saved), `{ type: 'text', text }`, `{ type: 'done', conversation }`, `{ type: 'failed', failure,
  conversation }`.

## Plan additions (`plan.ts`)

- `PLAN_SOURCES` + `coach`.
- `WeekFile.extra_minutes`: −2,400 … 1,200; `planFileProblem` adds "week time must be 0 or more"
  (`weeks.<n>.extra_minutes`).

## Today addition (`picks.ts`)

- `TodayView.coach = { checkInDue: boolean }`.

## State transitions

- Proposal: `pending → applied → (undone, derived)`; `pending → dismissed`; `invalid` final.
  Apply on stale basis keeps `pending` (409).
- Conversation turn: idle → busy (streaming) → idle (done | stopped | failed; failed sets
  `failure`, `canRetry`).
