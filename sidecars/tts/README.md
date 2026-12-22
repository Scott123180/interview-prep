# Text to speech sidecar (feature 017)

A small local HTTP program that speaks the interviewer's and the coach's words with
[Piper](https://github.com/OHF-Voice/piper1-gpl). The app server starts it as a child process on
127.0.0.1, like the speech-to-text sidecar next to it. Text and audio never leave this computer.
The Piper usage follows `~/git/open-language/backend/app/services/tts/piper.py` (credited in the
source).

## Set up

Install [uv](https://docs.astral.sh/uv/) (`curl -LsSf https://astral.sh/uv/install.sh | sh`), then
from the repository root:

```sh
uv sync --project sidecars/tts
```

Voices are two files each (`<id>.onnx` and `<id>.onnx.json`) in `~/.local/share/piper-voices/`
(Settings › Voices can change the folder). Nothing is downloaded on its own: Settings › Voices
offers "Download voice" for an English voice (default `en_US-lessac-medium`). Any Piper voice you
copy into the folder can be chosen.

## Run by hand

```sh
cd sidecars/tts/src && ../.venv/bin/python -m tts_sidecar --voices-dir ~/.local/share/piper-voices
```

It prints `{"event": "listening", "port": N}` and serves `GET /health`, `GET /voices` and
`POST /synthesize` (JSON `{"text", "voice", "speed"}` in, WAV out); it exits when its stdin
closes. See `specs/017-spoken-voice/contracts/sidecar.md`.

## Test

```sh
uv run --directory sidecars/tts --frozen --isolated --only-group test pytest -q   # Piper mocked, part of npm run test:all
npm run smoke:tts                                                              # opt-in: a real installed voice
```
