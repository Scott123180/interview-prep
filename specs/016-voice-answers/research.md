# Research: Voice answers (016)

## R1. Sidecar HTTP server: stdlib or a framework

- **Decision**: Python standard library `http.server.ThreadingHTTPServer` bound to `127.0.0.1`,
  port 0 (the OS picks a free port), and one JSON line on stdout
  `{"event":"listening","port":N}` once it listens. A `threading.Lock` serializes transcriptions
  (`WhisperModel.transcribe` is not thread-safe, per the reference repo's integration guide), while
  `/health` stays answerable during a long transcription. A daemon thread reads stdin and exits the
  process at EOF, so the sidecar dies with the app even when the app is killed hard.
- **Rationale**: three endpoints need no routing library; no extra dependency to install, audit or
  lock; port 0 avoids clashes with other apps and parallel test runs.
- **Alternatives**: FastAPI/uvicorn (two more dependencies, startup cost); stdin/stdout JSON-RPC
  (binary audio over a pipe needs framing; HTTP gives it for free and is easy to smoke by hand).

## R2. Reusing ~/git/speech-to-text

- **Decision**: copy and adapt `src/transcription/engine.py` (CUDA float16 → int8_float16 → CPU
  int8; lazy CUDA runtime failure on first transcribe reloads on CPU and retries once) and the
  `_preload_nvidia_libs` function of `src/app.py`, with a credit comment. Changes: the device
  setting (`auto` keeps the fallback chain; `cuda` raises `NoGpu` instead of falling back; `cpu`
  goes straight to int8), lazy load (first transcribe or warm-up, not the constructor),
  `local_files_only=True`, decoding from bytes (`faster_whisper.decode_audio` on a `BytesIO`, PyAV
  decodes WebM/Opus), `word_timestamps=True`, `language="en"`, and a model factory parameter so tests
  pass a fake. The sounddevice recorder is not needed: the browser captures audio.
- **Rationale**: proven on this machine (RTX 3070 Ti; models already cached); the brief asks to
  copy rather than import across repos.

## R3. How the server runs the sidecar and knows it is installed

- **Decision**: `sidecars/stt/.venv/bin/python -m stt_sidecar --model <m> --device <d>` with
  `cwd = sidecars/stt/src` (so `-m` finds the package; the uv project is `package = false`). uv is
  only needed to install: `uv sync --project sidecars/stt` (plus `--extra cuda` on an NVIDIA GPU).
  Installed = the venv python exists and `.venv/lib/python3*/site-packages/faster_whisper/` exists
  (pytest-only venvs created by `test:all` do not count). The sidecar also checks
  `importlib.util.find_spec("faster_whisper")` at start and exits with code 3 and an
  `{"event":"error","kind":"not_installed"}` line, as a second line of defense. When uv itself is
  not found (PATH or `~/.local/bin/uv`), the setup message starts with the uv install command.
- **Rationale**: `uv run` at run time would silently sync (download hundreds of MB) on first use;
  running the venv's python directly makes "not installed" a plain file check with an exact command.

## R4. Model cache and downloads

- **Decision**: the server checks the Hugging Face hub cache for
  `models--Systran--faster-whisper-<model>/snapshots/*/model.bin`, in `HF_HUB_CACHE`, else
  `HF_HOME/hub`, else `XDG_CACHE_HOME/huggingface/hub`, else `~/.cache/huggingface/hub`. Missing →
  status `download_needed` with the approximate size (tiny 75 MB, base 145 MB, small 480 MB, medium
  1.5 GB, large-v3 3 GB). "Download model" starts the sidecar and calls `POST /download`, which runs
  `faster_whisper.download_model(name)` in a thread (status `downloading`) then reports `idle`. The
  sidecar's model load always passes `local_files_only=True`, so a transcription never downloads.
- **Rationale**: D-244 (no automatic download) without starting Python just to show a status.

## R5. Voice answer data path

- **Decision**: the browser records (MediaRecorder, `audio/webm;codecs=opus` when supported) and
  posts the bytes to `POST /api/sessions/:id/recordings` (raw body, `Content-Type` = the recorder's
  type, at most 25 MB). The server transcribes through the STT runtime and keeps
  `{ id, bytes, mime, transcript }` for that session in memory (a new recording replaces the
  previous one; dropped at the end of the session or when sent). The answer turn body adds
  `recording: <id>`; the session computes delivery from the sent text and the transcript timings,
  writes `audio/answer-<n>.<ext>` only if keep audio is on, and saves the delivery entry. The
  Settings test posts to `POST /api/stt/transcribe` and nothing is kept.
- **Rationale**: audio never touches disk unless allowed (FR-022, SC-004); the turn API keeps its
  shape; sending the text the person edited stays the source of truth.
- **Alternatives**: keeping recordings in the browser and posting them with the turn (bigger turn
  request, base64 or multipart in the NDJSON POST); temp files (violates "no audio on disk").

## R6. Delivery metrics

- **Decision** (`packages/shared/src/delivery.ts`, pure):
  - words: tokens of the sent text containing a letter or digit.
  - fillers: lower-cased text split into word tokens (letters, digits, apostrophes); phrases from the
    list are matched longest first at each position, whole words only, each occurrence counted once
    and its words consumed; `counts` keyed by the list's spelling.
  - seconds: the speaking span (first word start → last word end) when word timings exist, else the
    recording duration; rounded to 0.1 s.
  - wpm: words ÷ (seconds ÷ 60), rounded to a whole number; 0 when seconds is 0.
  - pauses: gaps between consecutive timed words ≥ 2.0 s; count and the longest (0.1 s).
  - summary: voice answers, total seconds, average wpm (total words ÷ total minutes), fillers per
    minute (one decimal), long pauses total.
- **Rationale**: deterministic (SC-003); the speaking span drops hands-free's trailing 3 s silence
  and the time before the person starts.
- **Note**: "like" is counted as configured; it is also a verb ("I'd like"), and the person can
  remove it from `config/fillers.yaml`.

## R7. Hands-free silence detection

- **Decision**: in the browser, an `AnalyserNode` gives the RMS level every 100 ms. The detector
  (`voice/silence.ts`, pure) averages the first 500 ms as the background level; speech is a level
  above `max(background × 3, 0.02)`; once speech was heard, 3,000 ms continuously below it ends the
  turn. No speech → never ends on its own. The countdown is 5 s with Cancel.
- **Rationale**: no network, no extra model, deterministic with a fake level source in tests.
- **Alternatives**: Silero VAD in the sidecar (needs streaming audio there); the browser's
  `SpeechRecognition` (sends audio to a cloud service in Chrome; forbidden).

## R8. Testing without a model or a microphone

- **Decision**: pytest replaces the WhisperModel factory and the engine; the server's process
  manager is tested by spawning `apps/server/test-support/fake-sidecar.mjs` (a Node script speaking
  the same handshake and endpoints, behaviours chosen by an env variable); the local provider is
  tested with a fake launcher; practice and routes use `createFakeStt`. E2E servers run with
  `STT_PROVIDER=fake STT_FAKE_SCRIPT=e2e/fixtures/stt-script.yaml`, and Chromium gets
  `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream` (fake microphone, permission
  granted). `npm run smoke:stt` (opt-in) drives the real local provider on
  `sidecars/stt/fixtures/hello.wav` (espeak-ng, 16 kHz mono, ~3 s).
- **pytest in `test:all`**: a fifth parallel step runs
  `uv run --project sidecars/stt --frozen --only-group test pytest -q` (only pytest is installed,
  not faster-whisper); the step fails when uv is missing, with the install command. Its time is part
  of the printed total, so it counts toward the 300 s budget.

## R9. Push-to-talk interaction

- **Decision**: pointer down / Space down / Enter down on the mic starts recording. Release after
  ≥ 400 ms stops it (hold); a shorter press latches it, and the next press stops it (tap). Space is
  captured on the live screen when focus is not in a text field, select, link or other button; the
  mic button handles its own Space and Enter. `aria-pressed` reflects recording; the state line is
  a polite live region.
- **Rationale**: wireframe note 3 (button or Space) plus keyboard and motor accessibility.
