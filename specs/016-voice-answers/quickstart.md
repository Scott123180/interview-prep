# Quickstart: Voice answers (016)

## Automated (no model, no microphone)

```bash
npm run test:changed                 # while working
uv run --project sidecars/stt --frozen --only-group test pytest -q   # sidecar tests only
npx playwright test e2e/voice.spec.ts   # headless journey: fake STT + Chromium fake microphone
npm run test:all                     # typecheck, lint, vitest, pytest, e2e; < 300 s
```

## Real speech to text on this computer

```bash
uv sync --project sidecars/stt --extra cuda   # or without --extra cuda on CPU-only machines
npm run smoke:stt                             # opt-in: real sidecar on sidecars/stt/fixtures/hello.wav
npm run dev
```

1. Settings › Speech to text shows "Stopped (starts when you first record)" (or "Model download
   needed" → press Download model). Press Test microphone, speak, and see the transcript and time.
2. Practice › All options › Answer by: Push to talk › Start interview.
3. Hold the mic (or Space), answer, release; edit the transcript; Send answer. The answer shape
   panel shows length, pace, fillers and long pauses; the session file's front matter holds the
   `delivery` entry. With Keep audio on, `sessions/<id>/audio/answer-1.webm` exists.
4. Switch to Hands-free: recording starts after the interviewer's turn; stop talking for 3 s; the
   countdown sends it unless you press Cancel auto-send.
5. End the interview: the report shows the Delivery card.
