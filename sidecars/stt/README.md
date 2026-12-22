# Speech to text sidecar (feature 016)

A small local HTTP program that turns recorded answers into text with
[faster-whisper](https://github.com/SYSTRAN/faster-whisper). The app server starts it as a child
process on 127.0.0.1; it is the only Python in the project. Audio never leaves this computer.
The engine and the NVIDIA library preload are adapted from `~/git/speech-to-text` (credited in
the source).

## Set up

Install [uv](https://docs.astral.sh/uv/) (`curl -LsSf https://astral.sh/uv/install.sh | sh`), then
from the repository root:

```sh
uv sync --project sidecars/stt               # CPU
uv sync --project sidecars/stt --extra cuda  # NVIDIA GPU (adds the CUDA 12 libraries)
```

The model is not downloaded on its own: Settings › Speech to text shows "Download model" when the
chosen model (default `small`) is not in the Hugging Face cache yet.

## Run by hand

```sh
cd sidecars/stt/src && ../.venv/bin/python -m stt_sidecar --model small --device auto
```

It prints `{"event": "listening", "port": N}` and serves `GET /health`, `POST /transcribe` (audio
bytes in, text, segments and word timings out) and `POST /download`; it exits when its stdin
closes. See `specs/016-voice-answers/contracts/sidecar.md`.

## Test

```sh
uv run --directory sidecars/stt --frozen --isolated --only-group test pytest -q   # engine mocked, part of npm run test:all
npm run smoke:stt                                                              # opt-in: the real model on fixtures/hello.wav
```
