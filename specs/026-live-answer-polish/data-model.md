# Data model: Live answer polish

## TimeToStartEntry (shared `delivery.ts`)

| Field | Type | Rule |
|-------|------|------|
| answer | int ≥ 1 | the nth "You" message of the transcript (as `DeliveryEntry.answer`) |
| seconds | number ≥ 0 | one decimal; capped by the server at the session time since the last interviewer turn |

`MAX_START_MS = 3_600_000` bounds `TurnRequest.startMs`.

`summarizeStarts(entries)` → `null` for `[]`, else `{ answers, average (1 decimal), longest: { answer, seconds } }`
(the first of equal longest).

## Session front matter (`sessions/<id>/session.md`)

- New optional key `time_to_start: TimeToStartEntry[]` (default `[]`; written only when non-empty).
  Invalid entries are reported with the file and field like every other key.

## API shapes (shared `practiceApi.ts`)

- `TurnRequest.startMs?: int 0..MAX_START_MS` (only with `answer`).
- `SessionView.timeToStart?: TimeToStartEntry[]`.
- `TurnFailure.detail?: string` (at most 500 characters).

## Grade (shared `feedback.ts`)

- `GradeSchema`: same fields and minimums; no `max`/`maxLength` on summary, evidence, strengths,
  gaps, highlights, outline, nextSteps, storyPoints.
- `GRADE_LIMITS = { summary: 600, evidence: 4, strengths: 4, gaps: 4, highlights: 8, outline: 6, nextSteps: 4, storyPoints: 20 }`.
- `GradingStepSchema` = `preparing | grading | checking | saving | retrying` (`GRADING_STEPS` keeps
  the four numbered steps).

## Trends (shared `trendsApi.ts`)

- `StartTrendSchema = { answers: int ≥ 1, averageSeconds: number ≥ 0, previousAverageSeconds: number | null, change: up | down | steady | null }`.
- `TrendsView.start: StartTrend | null`.
- `START_STEADY = 1` (seconds) in `change.ts`.

## SessionFact (server history)

- `starts: number[]` — seconds of each timed answer; `[]` without timing.
