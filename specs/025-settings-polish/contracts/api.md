# API changes (025)

All under `/api`, loopback only.

## POST /settings/ai/restore-defaults → 200 `AiSettingsView`

Removes every job override from the personal `ai.yaml`. 409 `config_invalid` when that file is not
valid YAML or not a map.

## GET /settings/ai (changed)

Each `jobs[]` row adds `defaultSetting`.

## POST /settings/stt/restore-defaults → 200 `SttView`

Removes `model`, `device` and `start_at_launch` from the personal `stt.yaml`; stops a running sidecar
when the effective model or device changed. 409 `config_invalid` as for a save.

## GET /settings/stt (changed)

`defaults` added; `status.download` present while the model downloads.

## POST /settings/tts/restore-defaults → 200 `TtsView`

Removes `interviewer_voice`, `coach_voice`, `speed` and `start_at_launch` from the personal
`tts.yaml` and clears the roles waiting for a download. 409 `config_invalid` as for a save.

## PUT /settings/tts (changed)

When `interviewerVoice` or `coachVoice` names an offered voice that is not installed: the other keys
are saved, the download starts (or is joined when that voice is already downloading) with the role
waiting, and the role key is saved only after the download succeeds. 409 `download_running`
("Another voice is downloading. Wait for it to finish.") when a different voice is downloading.
Any other voice id is saved as before.

## GET /settings/tts (changed)

`voices` lists English voices only; `defaults` added; `status.download.roles` lists the waiting roles.
