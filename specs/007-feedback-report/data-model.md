# Data model: Feedback report (007)

All schemas are zod in `packages/shared/src/feedback.ts` (grade, file, API) and
`packages/shared/src/content.ts` (rubric file).

## Rubric (002 schema, extended)

| Field | Type | Rules |
|-------|------|-------|
| id | entity id | defaults to the file name |
| name | text | |
| description | text | optional |
| categories | entity id[] | ≥ 1, taxonomy categories |
| tracks | (`em` \| `ic`)[] | **new**, optional; missing = both |
| dimensions[] | RubricDimension | ≥ 1, unique ids |

**RubricDimension**: `id`, `name`, `description`, `expectations` (level id → text, optional),
`signals` (**new**, text[], default `[]`).

## HiringSignal

`strong-no | no | lean-no | lean-hire | hire | strong-hire` (in this order), labels Strong no, No,
Lean no, Lean hire, Hire, Strong hire.

## Grade (grader AI output, camelCase)

| Field | Type | Rules |
|-------|------|-------|
| signal | HiringSignal | |
| summary | text | ≤ 600 characters |
| dimensions[] | `{ id, score, comment, evidence[] }` | score int 1-5; evidence: quotes (≤ 4) |
| questions[] | GradeQuestion | ≥ 1 |
| nextSteps | text[] | 2-4 items |

**GradeQuestion**: `number` (int ≥ 1), `score` (int 1-5), `comment`, `strengths` (text[] ≤ 4),
`gaps` (text[] ≤ 4), `highlights` (`{ quote, kind: strong | vague | filler, note }`[] ≤ 8),
`outline` (`{ label, text }`[] 2-6).

## FeedbackReport (API, camelCase) and FeedbackFrontMatter (file, snake_case)

| API field | File key | Type |
|-----------|----------|------|
| session | session | session id (= folder name) |
| graded | graded | ISO date-time |
| level | level | `{ id, name }` |
| rubric | rubric | `{ id, name }` |
| ai | ai | AiUsed `{ provider, model, effort }` |
| signal | signal | HiringSignal |
| summary | summary | text |
| dimensions | dimensions | `{ id, name, score, comment, evidence[] }`[] (≥ 1) |
| questions | questions | `{ number, id, title, score, comment, strengths[], gaps[], highlights[], outline[] }`[] |
| nextSteps | next_steps | text[] 2-4 |
| quotes | quotes | `{ repaired: int ≥ 0, dropped: int ≥ 0 }` |

Unknown file keys are ignored. Read problems name the file and the dotted field.

## GradingStep

`preparing | grading | checking | saving`.

## FeedbackView (GET /api/sessions/:id/feedback)

| Field | Type | Notes |
|-------|------|-------|
| session | SessionView | 006 view (live or from file) |
| file | string | absolute path of `feedback.md` (whether or not it exists) |
| state | `none \| grading \| ready \| invalid` | |
| step | GradingStep or null | while grading |
| report | FeedbackReport or null | when ready |
| issue | `{ file, field, message }` or null | when invalid |
| failure | `{ kind, message }` or null | the last grading failure, until the next grade |
| blocked | text or null | why this session cannot be graded (running, nothing answered, no rubric) |
| rubric | `{ id, name }` or null | the rubric a grade would use now |
| grader | AiUsed | the grader job's current provider, model, effort |
| missingQuestions | entity id[] | asked or report question ids no longer in the content (widened by 008) |

State transitions:

```text
none ──grade──▶ grading(step…) ──ok──▶ ready (file written)
                                ──AiFailure / check fails──▶ none|ready|invalid (as before) + failure
ready|invalid ──grade(replace=true)──▶ grading … ──ok──▶ ready (file overwritten)
```

## GradeRequest and GradeEvent

- `GradeRequest`: `{ replace?: boolean }` (GradeRequest.replace, default false).
- `GradeEvent` (NDJSON): `{ type: 'step', step }` · `{ type: 'done', feedback: FeedbackView }` ·
  `{ type: 'failure', failure: { kind, message }, feedback: FeedbackView }`.

## Grading context (server only)

`{ view: SessionView, answered: { number, id, title, signals[], entries: TranscriptEntry[] }[],
level: { id, name, summary, track? }, rubric: Rubric }`.
