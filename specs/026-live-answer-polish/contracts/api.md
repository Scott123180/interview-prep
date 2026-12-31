# API changes: Live answer polish

## POST /api/sessions/:id/turns

Body gains `startMs` (optional, integer 0 to 3,600,000, only together with `answer`):

```json
{ "answer": "I brought data to the team.", "recording": "rec-1", "startMs": 4200 }
```

The server stores `min(startMs, session time since the last interviewer turn)` in seconds with one
decimal as `{ answer: n, seconds }`. An out-of-range value answers 400 `invalid_request` like any
invalid body. Without `startMs` nothing is stored. Streamed events are unchanged; the session
views they carry include `timeToStart`.

## GET /api/sessions/:id, GET /api/sessions/:id/feedback

`session.timeToStart` (list of `{ answer, seconds }`) when the session has any.

## POST /api/sessions/:id/feedback (NDJSON)

- A new step value `retrying` may appear after `grading` when the first answer was unusable.
- `failure` (in the `failure` event and in the view) may carry `detail`: the technical reason,
  for example `No structured output; the model wrote: "I tried again, …"`.

## GET /api/trends

`start`: `{ answers, averageSeconds, previousAverageSeconds, change }` or `null`.

## Session file

`time_to_start:` list in the front matter, after `delivery:`:

```yaml
time_to_start:
  - answer: 1
    seconds: 4.2
  - answer: 2
    seconds: 1.5
```
