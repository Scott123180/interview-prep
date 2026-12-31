# Data model: Settings polish (025)

No new files. Shared schema changes (`packages/shared`):

| Schema | Change |
|--------|--------|
| `JobRow` (aiApi.ts) | `defaultSetting: JobSetting`: the job's setting from the repo defaults |
| `SttStatus` (stt.ts) | `download?: { receivedMb: number ≥ 0, totalMb: number ≥ 0 }` while the model downloads |
| `SttView` (stt.ts) | `defaults: SttSettings`: repo defaults over the built-in ones |
| `TtsStatus.download` (tts.ts) | adds `roles: SpeechRole[]`: roles that get the voice when it arrives |
| `TtsView` (tts.ts) | `defaults: TtsSettings`; `voices` now lists English voices only |

Personal settings files: unchanged formats. Restore removes keys:

- `ai.yaml`: every entry under `jobs:` (other top-level keys kept)
- `stt.yaml`: `model`, `device`, `start_at_launch` (`keep_audio` kept)
- `tts.yaml`: `interviewer_voice`, `coach_voice`, `speed`, `start_at_launch` (`voices_dir` kept)

State (server memory): the voice download keeps `{ voice, receivedMb, totalMb, roles }` and its
last error, as before, plus the waiting roles.
