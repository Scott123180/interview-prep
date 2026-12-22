# Data model: Voice answers (016)

Shared zod schemas in `packages/shared/src/stt.ts` and `delivery.ts`; changes in
`practiceApi.ts` and `sessionFile.ts`.

## SttSettings (`config/stt.yaml`, personal `stt.yaml`)

| Field | Type | Default | Rule |
|-------|------|---------|------|
| model | `tiny \| base \| small \| medium \| large-v3` | `small` | one of `STT_MODELS` |
| device | `auto \| cuda \| cpu` | `auto` | |
| startAtLaunch (`start_at_launch`) | boolean | false | |
| keepAudio (`keep_audio`) | boolean | false | |

Files use snake_case; invalid fields are reported (`ConfigError`, naming file and field) and the
default is used.

`STT_MODELS`: `[{ id, label, sizeMb }]` — tiny 75, base 145, small 480, medium 1500, large-v3 3000.

## Fillers (`config/fillers.yaml`)

`fillers: string[]` (1-100 entries, each 1-40 characters, lower-case words separated by single
spaces). Default list: um, uh, er, ah, hmm, like, you know, I mean, sort of, kind of, basically,
actually, literally (stored lower-case: `i mean`).

## SttStatus

| Field | Type | Notes |
|-------|------|-------|
| state | `not_installed \| download_needed \| downloading \| stopped \| starting \| loading \| ready \| failed` | |
| message | string | plain text shown as is |
| model | string | the configured model |
| device | `cuda \| cpu \| null` | known once the sidecar loaded the model |
| command | string? | setup command (not installed) |
| downloadMb | number? | download needed |
| available | boolean | voice answers usable: `stopped \| starting \| loading \| ready \| failed` |

State transitions (local provider):

```
not_installed ──(files appear; re-probe on every view)──▶ download_needed | stopped
download_needed ──Download model──▶ downloading ──▶ stopped | ready-to-load
stopped ──first use / start at launch / Restart──▶ starting ──handshake──▶ (sidecar health)
   sidecar health: idle → "stopped"-like ready to load; loading → loading; ready → ready
any running ──process exit──▶ failed (crashed) ──next use / Restart──▶ starting
```

## SttView (GET /api/settings/stt)

`{ testMode: boolean, status: SttStatus, settings: SttSettings, models: STT_MODELS,
personalFile: string, configErrors: ConfigError[], fillers: string[] }`

## Transcript

| Field | Type |
|-------|------|
| text | string (trimmed) |
| durationSec | number ≥ 0 (decoded audio length) |
| segments | `{ start, end, text }[]` (seconds) |
| words | `{ start, end, word }[]` (seconds; `word` trimmed) |
| model | string |
| device | `cuda \| cpu \| fake` |
| elapsedMs | integer (time the transcription took, server side) |

## SttFailure (server) → API `stt_failed`

Kinds: `not_installed`, `download_needed`, `downloading`, `crashed`, `timeout`, `no_gpu`,
`bad_audio`, `busy`. Each has a plain message; `not_installed` includes the setup command,
`download_needed` the size and "Download it in Settings › Speech to text".

## DeliveryMetrics

| Field | Type | Rule |
|-------|------|------|
| seconds | number | speaking span, 0.1 s |
| words | integer | from the sent text |
| wpm | integer | words ÷ minutes, 0 when seconds = 0 |
| fillers | `{ total: int, counts: Record<string, int> }` | counts only for fillers found |
| pauses | `{ count: int, longest: number }` | gaps ≥ 2 s; longest 0 when none |

## DeliveryEntry (front matter `delivery[]`)

`DeliveryMetrics` + `answer: int ≥ 1` (the nth "You" message of the transcript) + `audio?:
string` (path relative to the session folder, `audio/answer-<n>.webm`).

## DeliverySummary (derived, never stored)

`{ answers, seconds, wpm, fillersPerMinute, fillers, pauses }` over the delivery entries.

## Practice changes

- `AnswerBy = 'typing' | 'push-to-talk' | 'hands-free'`.
- `PracticeSetup.answerBy?: AnswerBy` (absent = typing).
- `SessionView.delivery?: DeliveryEntry[]`.
- `TurnRequest.recording?: string` (requires `answer`).
- `RecordingView = { id: string, transcript: Transcript, delivery: DeliveryMetrics }` (POST
  recordings response; delivery computed on the transcript text).
- Session front matter: `answer_by?: AnswerBy`, `delivery?: DeliveryEntry[]` (default `[]`).

## Pending recording (server memory, per live session)

`{ id: string (random), bytes: Uint8Array, mime: string, transcript: Transcript }`; at most one per
session; replaced by a new recording; dropped when sent, at the end of the session, or when the
session leaves memory.
