# Quickstart: Spoken voice (017)

## Automated (no voice model)

```bash
npm run test:changed
uv run --directory sidecars/tts --frozen --isolated --only-group test pytest -q
npx playwright test e2e/spoken-voice.spec.ts   # fake TTS, headless
npm run test:all                               # < 300 s
```

## Real voices on this computer

```bash
uv sync --project sidecars/tts
npm run smoke:tts      # opt-in: synthesizes a sentence with an installed voice, or says none is installed
npm run dev
```

1. Settings › Voices: "No English voice installed" → choose a voice → Download voice. Pick the
   interviewer and coach voices, set the speed, press Test interviewer voice.
2. Practice: "Interviewer voice" is checked → Start interview: the question is spoken as it
   streams. Press Replay; press Hide interviewer text.
3. Hands-free: listening starts after the voice finishes.
4. End → the report: Listen to feedback.
5. Settings › Privacy: keep audio on, answer by voice, then History › the session: play your
   answer. Delete all saved audio removes it.
