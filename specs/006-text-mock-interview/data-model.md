# Data model: Typed mock interview (006)

All schemas are zod in `packages/shared/src/practiceApi.ts` (API, camelCase) and
`packages/shared/src/sessionFile.ts` (file, snake_case, D-031).

## PracticeSetup (request body of POST /api/sessions)

| Field | Type | Rules |
|-------|------|-------|
| type | entity id | a taxonomy category; system-design and coding refused (M7) |
| level | level id | a level of the scale |
| persona | entity id | a persona of kind `interviewer` |
| pushback | `low \| medium \| high` | |
| source | PracticeSource | |
| length | SessionLength | |
| feedback | `end \| after-each` | `after-each` refused until 007 |

**PracticeSource** (discriminated on `kind`): `{ kind: 'category', subcategory?: id }`,
`{ kind: 'collection', collection: string }` (file ids or `smart:never-practiced`),
`{ kind: 'question', question: id }`, `{ kind: 'random' }`.

**SessionLength**: `{ kind: 'questions', count: 1 | 3 | 5 }` or
`{ kind: 'minutes', minutes: 15 | 35 | 45 | 60 }`. Planned count: `count`, or
`ceil(minutes / 10)`. Time limit: `minutes × 60 000` ms, none for question counts.

## TranscriptEntry

| Field | Type | Notes |
|-------|------|-------|
| speaker | `interviewer \| you` | |
| kind | `question \| follow-up \| answer \| closing` | `closing` only from the interviewer |
| question | int ≥ 1 or null | the question number; null for closing |
| text | string | trimmed, non-empty |

## SessionView (API)

| Field | Type | Notes |
|-------|------|-------|
| id | string | folder name `YYYY-MM-DD-<type>-<persona>[-n]` |
| file | string | absolute path of `session.md` |
| setup | PracticeSetup | |
| labels | `{ type, level, persona }` | display names |
| ai | AiUsed `{ provider: claude \| antigravity \| fake, model, effort }` | |
| status | `active \| completed \| ended-early \| interrupted` | |
| paused | boolean | |
| phase | `interviewer \| answer \| done` | whose move it is |
| busy | boolean | an interviewer turn is running |
| questionNumber | int ≥ 0 | 0 before the first question is asked |
| questionCount | int ≥ 1 | planned count (asked count once read from a file) |
| followUpsAsked | int 0-2 | on the current question |
| startedAt, endedAt | ISO string, ISO or null | |
| elapsedMs | int | excluding paused time |
| remainingMs | int or null | null for question counts; ≥ 0 |
| transcript | TranscriptEntry[] | |
| questions | `{ id, title }[]` | asked so far, in order |
| scratchpad | string | |
| failure | `{ kind: FailureKind, message }` or null | the last turn's failure, until retried |

State transitions (`phase` × `status`):

```text
create ─▶ phase=interviewer (open pending) ──turn ok──▶ phase=answer
answer sent ─▶ phase=interviewer (step pending) ──turn ok: question/follow-up──▶ phase=answer
                                               ──turn ok: closing──▶ phase=done, status=completed
turn fails ─▶ failure set, phase stays interviewer; Try again re-runs the pending message
pause/resume: only in phase=answer or interviewer-not-busy; status stays active
end ─▶ status=ended-early (or completed if phase=done), phase=done, conversation closed
file with no `ended` and no live session ─▶ status=interrupted when read
```

## TurnEvent (NDJSON lines of POST /turns)

`{ type: 'text', text }` · `{ type: 'done', session: SessionView }` ·
`{ type: 'failure', failure: { kind, message }, session: SessionView }`

## Requests

- `TurnRequest`: `{ answer?: string }` — trimmed, 1..20 000 characters when present; required
  in phase `answer`, absent in phase `interviewer` (start or Try again).
- `ScratchpadRequest`: `{ text: string }` — at most 100 000 characters.
- `PersonaList` (GET /api/personas): `{ personas: Persona[] }` (002 `Persona`, kind interviewer).

## SessionFrontMatter (`sessions/<id>/session.md`)

| Key | Type | Rules |
|-----|------|-------|
| id | entity id | equals the folder name |
| started | ISO date-time string | |
| ended | ISO date-time string | optional |
| status | `active \| completed \| ended-early` | |
| type, level, persona | ids | |
| pushback | low/medium/high | |
| feedback | `end \| after-each` | |
| length | `{ questions: n }` or `{ minutes: n }` | exactly one key |
| source | `{ kind, subcategory?, collection?, question? }` | the kind's field required |
| ai | `{ provider, model, effort }` | provider `claude \| antigravity \| fake` |
| paused_ms | int ≥ 0 | default 0 |
| questions | entity id[] | asked so far, in order (D-041) |

Unknown keys are ignored (D-030). Validation issues name the file and the dotted field path.

## Interviewer persona (002, seeded)

`content/personas/{friendly-recruiter,hiring-manager,bar-raiser,staff-engineer}.md`, kind
`interviewer`, pushback low / medium / high / medium; the body describes the behavior and goes
into the system prompt.
