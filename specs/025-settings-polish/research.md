# Research: Settings polish (025)

## R1. Why the AI table overflows, and the layout

- **Finding**: measured headlessly with the fake providers: the wrapper is 844 px at 1280 and 1440
  px windows (content max 60rem) and 668 px at 1024 px; the table needs 930–964 px. A `<select>`
  is as wide as its longest option, and the disabled options read "Gemini (agy): Claude only for
  research" (356 px column). The table also has `min-width: 44rem`, and Status gets what is left.
- **Decision**: short option labels ("Gemini (agy)", disabled) with the reason as a hint under the
  select; `table-layout: fixed` with column shares and `width: 100%` selects so the table always
  equals its box; a container query (`container-type: inline-size` on the wrapper) stacks rows into
  labeled blocks below 48rem. The table elements get explicit ARIA roles so a CSS display change
  cannot drop table semantics in any browser.
- **Alternatives**: wider content max for Settings only (other screens keep 60rem; the table still
  breaks at 1024 px); keeping the inner scroll at 360 px (what you objected to); a media query
  (the box width, not the window, decides).

## R2. Speech model download progress without changing the sidecar

- **Finding**: faster-whisper downloads through `huggingface_hub.snapshot_download` into
  `<hub cache>/models--Systran--faster-whisper-<model>/`: files arrive in `blobs/` (as
  `<hash>.incomplete` while downloading, renamed when done); `snapshots/` holds symlinks. The app
  already knows the hub cache folder (`hubCacheDir`) and each model's approximate size (`STT_MODELS`).
- **Decision**: while the sidecar's health is `downloading`, sum the sizes of regular files (not
  symlinks) under the model folder and report `{ receivedMb, totalMb }` with received capped at the
  total; errors read as 0. The poll (every second) re-measures.
- **Alternatives**: a progress callback in the Python sidecar (faster-whisper hard-codes a disabled
  tqdm; replacing `download_model` means more sidecar code and pytest changes for the same number).

## R3. Pick a voice to download it

- **Decision**: the role select includes offered English voices that are not installed, labeled
  "… · download, about 63 MB". `PUT /settings/tts` treats an offered, not-installed voice for a role
  as "download, then assign": the other keys are saved at once; the download starts (or joins when
  the same voice is already downloading) with the role recorded as waiting; when it succeeds the
  waiting roles are saved; on failure nothing is saved for them and the status says why. A different
  voice while one downloads answers 409 `download_running`. A restore of the voice defaults clears
  the waiting roles. The old `POST /settings/tts/download` stays for compatibility but the UI no
  longer uses it.
- **Alternatives**: save the role first and let it be "not installed" during the download (a failure
  leaves a broken voice); download automatically on Automatic (would download without a pick).

## R4. Restore defaults

- **Decision**: defaults are the repo defaults file over the built-in defaults, as the loaders
  already compute them; views expose them. Restore removes keys from the personal file
  (`document.delete` / `deleteIn(['jobs', job])`), keeping comments and other keys, through the same
  write path (`writeAppConfig`). A personal file that is not valid YAML refuses with the save's
  message (409 `config_invalid`). Web: one `RestoreDefaults` component takes the list of changes
  (label, current, default) and renders the button, the confirmation and Cancel.
- **Restorable keys**: AI — every job; speech — `model`, `device`, `startAtLaunch`; voices —
  `interviewerVoice`, `coachVoice`, `speed`, `startAtLaunch`.

## R5. English only

- **Decision**: `view.voices` lists only voices whose language starts with `en`; role resolution
  keeps the full list so a hand-set non-English voice gets its own message ("… isn't an English
  voice. Pick another in Settings › Voices.") instead of "isn't installed". The automatic choice was
  already English only. The no-voice messages say "Pick a voice in Settings › Voices to download it."

## R6. Restart rules

- **Decision**: a small `EngineActions` component shows "Check again" for `not_installed` and
  "Restart …" plus its explanation for `failed`; both call the existing restart endpoints (restart
  re-probes the install). The STT and TTS not-installed messages say "then press Check again".
