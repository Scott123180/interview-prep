# Implementation Plan: Settings polish

**Branch**: `025-settings-polish` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

Seven Settings fixes from your M9 feedback (D-409 to D-415), all inside the existing modules:

- **AI table layout** (web CSS + `AiJobRow`): the table gets `table-layout: fixed` with column
  shares and selects that fill their cell, so it fits any box of 48rem or more; a container query on
  the table's wrapper stacks each job into a labeled block below 48rem. Disabled provider options get
  short labels; the reason moves to a hint under the select (research R1).
- **Tests that say what they test** (web only): "Test model" / "Test all models", one explanation
  line, "Passed: … answered in N.N s" / "Failed: …"; Test microphone and voice tests explained, and
  their announcements name what passed or played.
- **Restore defaults** (shared, server, web): each settings view gains its defaults (AI: each row's
  `defaultSetting`; speech and voices: `defaults`). New `POST /settings/{ai,stt,tts}/restore-defaults`
  remove the restorable keys from the personal file (`yamlSettings.reset`, `resetJobSettings`), and a
  shared `RestoreDefaults` web component shows the button only when something differs, with an
  inline confirmation listing the changes (research R4).
- **Restart only when it helps** (web + one server message): shown as "Check again" when not
  installed, "Restart speech to text" / "Restart voices" with an explanation when failed.
- **Speech model progress** (server + web): while the sidecar reports `downloading`, the local STT
  provider measures the bytes under the model's Hugging Face cache folder
  (`models--Systran--faster-whisper-<model>`, regular files only, `.incomplete` included) against the
  model's listed size, capped at the total; `SttStatus.download` carries `{ receivedMb, totalMb }`
  and Settings shows a `<progress>` bar (research R2). No sidecar change.
- **English-only voices** (server): the view lists only English installed voices; a role set by hand
  to a non-English voice is reported and never used (research R5).
- **Pick to download** (shared, server, web): `PUT /settings/tts` with a role voice that is an offered
  voice not installed starts its download with that role waiting, saves the other keys at once, and
  saves the role's voice only when the download succeeds (D-433). `TtsStatus.download` gains
  `roles`. The role selects list offered voices with "download, about N MB", show progress under
  the waiting select and disable other not-installed voices meanwhile; the "Voice to download" block
  goes (research R3).

## Technical Context

**Language/Version**: TypeScript strict, Node.js ≥ 22

**Primary Dependencies**: existing only (Hono, React, zod, yaml); no new packages

**Storage**: the personal `ai.yaml`, `stt.yaml`, `tts.yaml` beside the app config (unchanged
formats; restore removes keys). No library files change.

**Testing**: Vitest — shared schemas; server `yamlSettings.reset`, `resetJobSettings`, STT progress
measurement on a temp cache folder, TTS runtime pick/download/assign with the fake provider and a
controllable download, English-only resolution, routes in-process; web components with mocked
fetch (layout markup, test wording, restore confirmation, restart visibility, progress, pick to
download). Playwright (headless): `e2e/ai-settings.spec.ts` extended (Test model wording, restore
defaults, no horizontal overflow at 1280/1440/360); `e2e/settings.spec.ts` gains the voices pick and
restore journey (it runs after every other spec, so changing voices cannot disturb them).

**Target Platform**: local web app (127.0.0.1)

**Project Type**: web application (npm workspaces)

**Performance Goals**: status polls stay cheap: measuring the model folder is one directory walk of
a few files per second while downloading only

**Constraints**: no real downloads or CLIs in tests; works at 360 px; full suite < 300 s

**Scale/Scope**: one screen (Settings) and four voice messages elsewhere

## Constitution Check

| Principle | Check |
|-----------|-------|
| I. Spec-first, gated | Spec, clarifications (D-433 to D-437) and this plan precede code; layout deviation from the wireframe's scrolling table logged (D-436) |
| II. TDD, fast | Server and component tests first per story; one extra E2E test only for the voices journey; detail stays in unit tests |
| III. Headless E2E | Both specs headless against the fake providers; the voices journey runs in the `settings` project after `main` |
| IV. Files are the truth | Settings stay YAML; restore deletes keys and keeps comments and other keys |
| V. Providers behind interfaces | AI test still goes through `forJob`; STT/TTS through their providers; no fallback; no new data leaves the machine |
| VI. Suggestions, not silent changes | No AI inference involved; restore is your explicit, confirmed action (D-434) |
| VII. Simple, accessible UI | One primary action per section kept; every new control labeled and announced; 360 px without sideways scroll |
| VIII. Small, typed modules | Changes stay inside `ai/`, `stt/`, `tts/`, `config/` and `web/settings`; one new shared web component; functions ≤ 30 lines |
| IX. Three checks | analyze, code review, converge |

Post-design re-check: no violations.

## Project Structure

### Documentation (this feature)

```text
specs/025-settings-polish/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/api.md, contracts/ui.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/
  aiApi.ts        JobRow.defaultSetting
  stt.ts          SttStatus.download, SttView.defaults
  tts.ts          TtsStatus.download.roles, TtsView.defaults
apps/server/src/
  config/yamlSettings.ts   load() also returns defaults; reset(file, keys)
  ai/settings.ts           loadAiSettings returns defaults; resetJobSettings(file)
  ai/runtime.ts, ai/view.ts  restoreDefaults(); defaultSetting per row
  stt/probe.ts             downloadedBytes(model, env, home)
  stt/local.ts             download progress in status; "Check again" wording
  stt/runtime.ts           restoreDefaults(); defaults in view
  tts/voices.ts            English-only resolution and messages
  tts/runtime.ts           pick-to-download, role assignment, restoreDefaults(), English-only view
  routes/ai.ts, stt.ts, tts.ts   POST …/restore-defaults; PUT /settings/tts 409 download_running
apps/web/src/settings/
  AiSection.tsx, AiJobRow.tsx, aiRows.ts   layout, test wording, restore
  SpeechSection.tsx, VoicesSection.tsx      restore, restart rules, progress, pick to download
  RestoreDefaults.tsx (new), EngineActions.tsx (new), DownloadProgress.tsx (new)
apps/web/src/styles/base.css               AI table layout, stacked blocks, progress
apps/web/src/speech/availability.ts, practice/SetupForm.tsx (messages only, if they word downloads)
e2e/ai-settings.spec.ts, e2e/settings.spec.ts, e2e/screenshots/screens.ts
```

**Structure Decision**: the existing web application layout; no new modules.

## Complexity Tracking

No constitution violations to justify.
