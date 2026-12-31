# Data model: Live feedback and coach hints

## FeedbackTiming (changed)

`'end' | 'after-each' | 'hints'`. `after-each` and `hints` only for `allowsLiveFeedback(type)` (behavioral, people-management, open-ended); never for loop rounds (the loop service sets `end`).

## AnswerNote (API, camelCase)

| Field | Type | Rule |
|-------|------|------|
| answer | int ≥ 1 | the nth candidate entry of the transcript (same numbering as delivery and time to start) |
| question | int ≥ 1 | the question the answer belongs to (never 0) |
| score | int 1-5 | against the session's rubric |
| text | string 1-300 | cut at a word boundary with an ellipsis |

File (`session.md` front matter `answer_notes`): same keys. Default `[]`, written only when non-empty. Unique by `answer` (a later note replaces an earlier one).

## CoachHint (API)

| Field | Type | Rule |
|-------|------|------|
| question | int ≥ 1 | question number when given |
| atMs | int ≥ 0 | session elapsed time when given |
| text | string 1-600 | cut at a word boundary |
| story | `{ slug, title }` or null | only a story listed to the coach |
| auto | boolean | offered automatically (`hints` timing) |

File (`coach_hints`): `{ question, at_ms, text, story?: { slug, title }, auto }`. Default `[]`, written only when non-empty.

## AI answers

- `AnswerNoteGradeSchema`: `{ score: int 1-5, note: string min 1 }` (no max: cut in code, D-442).
- `CoachHintAnswerSchema`: `{ hint: string min 1, story: string }` (`""` = none).

## SessionView (changed)

`answerNotes?: AnswerNote[]`, `coachHints?: CoachHint[]` (live and file views).

## Requests

- `AnswerNoteRequestSchema`: `{ answer: int ≥ 1 }` → `AnswerNoteResponseSchema` `{ note: AnswerNote, session: SessionView }`.
- `CoachHintRequestSchema`: `{ auto?: boolean, draft?: string max 20,000 }` → `CoachHintResponseSchema` `{ hint: CoachHint | null, session: SessionView }`.

## Limits

`ANSWER_NOTE_MAX = 300`, `HINT_TEXT_MAX = 600`, `MAX_HINTS_PER_QUESTION = 3`, `HINT_DRAFT_MAX = 4000` (characters sent to the coach), `HINT_STORIES_MAX = 40`.
