# Contract: the text-to-speech sidecar (`sidecars/tts/`)

Run: `sidecars/tts/.venv/bin/python -m tts_sidecar --voices-dir <dir> [--port 0]` with
`cwd = sidecars/tts/src`. Binds `127.0.0.1` only. Install: `uv sync --project sidecars/tts`.

## Startup

- Missing `piper` package → prints `{"event":"error","kind":"not_installed","message":"..."}` and
  exits with code 3. Bad arguments → exit code 2.
- Listening → prints `{"event":"listening","port":N}` (one line, flushed). No voice is loaded.
- Exits when its stdin reaches end of file.

## GET /health → 200

`{ "state": "idle|ready|failed", "loaded": ["en_US-lessac-medium"], "error": { "kind", "message" } | null }`

## GET /voices → 200

`{ "voices": [{ "id", "language", "quality", "sample_rate" }] }` — every `<id>.onnx` with its
`<id>.onnx.json` in the voices folder, sorted by id.

## POST /synthesize

Body JSON `{ "text": str (1-1000 chars), "voice": id, "speed": 0.5-2.0 }`.

- 200 `Content-Type: audio/wav` — 16-bit mono WAV at the voice's sample rate (`length_scale = 1/speed`).
- 400 `{ "error": { "kind": "bad_text", "message" } }` — empty/too long text, bad JSON, bad speed, bad id.
- 404 `{ "error": { "kind": "voice_missing", "message" } }` — the voice's files are not in the folder.
- 500 `{ "error": { "kind": "failed", "message" } }` — Piper raised.

At most 3 loaded voices are kept (least recently used out); one synthesis at a time (a lock).
