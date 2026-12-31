# Quickstart: Coach dictation

- Unit: `npx vitest run apps/web/src/coach apps/web/src/voice`
- E2E: `npx playwright test e2e/coach.spec.ts` (headless, fake microphone, `STT_PROVIDER=fake`; every recording is heard as the line in `e2e/fixtures/stt-script.yaml`).
- By hand: `npm run dev`, open Coach with speech to text ready (Settings › Speech to text), press the mic, speak, stop, edit the transcript, Send; switch to Typing and see the box; choose Hands-free and speak after the reply ends.
- Expected: one input at a time; nothing sent before Send (or the hands-free countdown); no audio file under the library for coach messages.
- Screenshot: `npm run screenshots` includes `coach-voice`.
