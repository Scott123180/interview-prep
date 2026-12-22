# Data model: Spoken voice (017)

Shared zod schemas in `packages/shared/src/tts.ts` and `speech.ts`; changes in `practiceApi.ts`,
`sessionFile.ts`, `historyApi.ts`, `stt.ts`, `api.ts`.

## TtsSettings (`config/tts.yaml`, personal `tts.yaml`)

| Field (file key) | Type | Default | Rule |
|------------------|------|---------|------|
| interviewerVoice (`interviewer_voice`) | `'auto' \| voice id` | `auto` | voice id `^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$`, no `..` |
| coachVoice (`coach_voice`) | `'auto' \| voice id` | `auto` | same |
| speed (`speed`) | number | 1.0 | 0.7 … 1.3, multiples of 0.1 |
| voicesDir (`voices_dir`) | string | `~/.local/share/piper-voices` | `~` expanded |
| startAtLaunch (`start_at_launch`) | boolean | false | |

`TtsSettingsPatch` = every field optional (PUT body). Invalid file fields are reported
(`ConfigError`, file and field) and the default is used.

## OFFERED_VOICES

`[{ id: 'en_US-lessac-medium', label: 'Lessac (US English, medium)', sizeMb: 63, default: true },
{ id: 'en_US-ryan-medium', label: 'Ryan (US English, medium)', sizeMb: 63 }, { id:
'en_US-amy-medium', label: 'Amy (US English, medium)', sizeMb: 63 }]`

## InstalledVoice

| Field | Type | Notes |
|-------|------|-------|
| id | string | file name without `.onnx` |
| language | string | `language.code` of the JSON (`en_US`), else the id's prefix |
| label | string | "Lessac · en_US · medium" (name from the id, capitalized) |
| english | boolean | language starts with `en` |

Installed = `<id>.onnx` and `<id>.onnx.json` both exist in the voices folder (`.part` files ignored).

## TtsStatus

| Field | Type | Notes |
|-------|------|-------|
| state | `not_installed \| no_voice \| downloading \| stopped \| starting \| ready \| failed` | |
| message | string | plain |
| command | string? | setup command (not installed) |
| download | `{ voice, receivedMb, totalMb }?` | while downloading |
| roles | `{ interviewer: RoleVoice, coach: RoleVoice }` | |
| available | boolean | engine usable and the interviewer has a voice |

`RoleVoice = { voice: string \| null, problem: string \| null }` (resolved voice id or why not).

State rules (local provider): not installed (no venv `piper`) → `not_installed`; else downloading
→ `downloading`; else no English voice installed and both roles auto → `no_voice`; else running →
`ready` (or `failed` when the last call crashed); launching → `starting`; else `stopped`.
`available` = state in `stopped | starting | ready | failed` and `roles.interviewer.voice` non-null.

## TtsView (GET /api/settings/tts)

`{ testMode, status, settings, voices: InstalledVoice[], offered: (OFFERED_VOICES[number] & {
installed: boolean })[], personalFile, configErrors }`

## SpeakRequest (POST /api/tts/speak)

`{ text: string (1..1000 after speakableText), role: 'interviewer' | 'coach' }` → `audio/wav`.

## TtsFailure (server) → API `tts_failed` (503)

Kinds: `not_installed`, `no_voice`, `voice_missing`, `downloading`, `download_failed`, `crashed`,
`timeout`, `bad_text`, `failed`. `bad_text` answers 400 `invalid_request`.

## Practice and session file

- `PracticeSetup.interviewerVoice?: boolean`; front matter `interviewer_voice?: boolean`.
- `SttSettingsPatchSchema` = `SttSettingsSchema.partial()` (PUT /api/settings/stt body).

## Attempt (history)

`recordings: { entry: int ≥ 0 (index into entries), file: string (answer-<n>.<ext>) }[]`
(default `[]`).

## SavedAudio (GET /api/audio)

`{ recordings: int, sessions: int, bytes: int }`; `DELETE /api/audio` →
`{ deleted: int (files), sessions: int, skipped: int (running sessions) }`.

## Spoken summary (web, derived)

`string[]` sentences (research R11).

## Speech queue (web, memory)

Items `{ text, role, audio: Promise<Blob> }`; state `{ speaking: boolean, index, total, error?:
string, blocked?: true }`; one queue per hook; one shared output.
