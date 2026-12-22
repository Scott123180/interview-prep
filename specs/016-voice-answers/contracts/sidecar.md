# Contract: the speech-to-text sidecar (`sidecars/stt/`)

Run: `sidecars/stt/.venv/bin/python -m stt_sidecar --model <model> --device <auto|cuda|cpu>
[--port 0]` with `cwd = sidecars/stt/src`. Binds `127.0.0.1` only.

## Startup

- Preloads pip-installed `nvidia-*-cu12` libraries (no-op without them).
- Missing `faster_whisper` → prints `{"event":"error","kind":"not_installed","message":"..."}`
  and exits with code 3.
- Bad arguments → exit code 2 (argparse).
- Listening → prints `{"event":"listening","port":N}` (one line, flushed). No model is loaded.
- Exits when its stdin reaches end of file.

## GET /health → 200

```json
{ "state": "idle|loading|ready|downloading|failed", "model": "small", "device": "cuda|cpu|null",
  "error": { "kind": "no_gpu|failed|download_failed", "message": "..." } | null }
```

## POST /download → 202 health

Starts `download_model(model)` in a background thread (state `downloading`); afterwards `idle`, or
`failed` with `download_failed`. A second call while downloading is a no-op.

## POST /transcribe

Body: the audio bytes (any format PyAV decodes: WebM/Opus, Ogg, WAV, MP4). Empty body → 400.

- 200 `{ "text", "duration", "segments": [{ "start", "end", "text" }], "words": [{ "start",
  "end", "word" }], "model", "device" }` — loads the model first when needed (state `loading`).
- 400 `{ "error": { "kind": "bad_audio", "message" } }` — empty or undecodable audio.
- 409 `{ "error": { "kind": "download_needed", "message" } }` — model not in the local cache.
- 409 `{ "error": { "kind": "downloading", "message" } }` — a download is running.
- 500 `{ "error": { "kind": "no_gpu" | "failed", "message" } }`.

One transcription at a time (a lock); `/health` answers meanwhile.
