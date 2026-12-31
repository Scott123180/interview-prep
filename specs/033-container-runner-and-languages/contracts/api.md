# API: coding runner (033)

All under `/api`, JSON, errors as `{ error: { code, message } }` (existing handlers).

## GET /coding/runtimes

`200 RuntimesView` (data-model.md). Cached detection; cheap to poll once a second while
`setup.running`.

## POST /coding/check

Re-detects the container tool and re-reads image state. `200 RuntimesView`.

## POST /coding/setup

Starts setting up every image that is not ready (pull by digest or build). Returns at once:
`202 RuntimesView` with `setup.running: true` (or the running setup when one is already going).
`409 no_runtime` when no container tool works. When nothing is missing: `200` with
`setup.running: false`.

## POST /sessions/:id/run (changed)

Request `RunRequest { mode, language, code }`: `language` is any of the seven. `400
language_unavailable` when the session's problem has no starter for that language (021-format
problems). A language whose image is missing, or no container tool: `200` with
`status: runtime_missing` and a message naming what to do.

## PUT /sessions/:id/code (changed)

Accepts any of the seven languages; the same `language_unavailable` rule.

## CLI

`npm run coding:images` — set up every missing image, printing `[n/total] Pulling Python 3.13…`
lines and a final summary; exit 1 with the error when a step fails or no tool works.
