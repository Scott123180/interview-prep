# M5 review: voice

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173.

1. **Settings → Speech to text:** press **Download model** the first time, then **Test
   microphone**. The default model is `small`, and the device is chosen for you, using the GPU
   when there is one.
2. **Settings → Voices:** press **Download voice**. The default is en_US-lessac-medium. Pick the
   interviewer and coach voices and the speed, and try them.
3. **Practice:** set **Answer by → Voice** and turn **Interviewer voice** on.
   - The interviewer speaks each sentence as it arrives. You can hide its text.
   - Answer with push-to-talk (hold or tap the mic, or press Space), or hands-free. Hands-free
     stops after 3 s of silence, then sends after a 5 s countdown you can cancel.
   - Review and edit the transcript before sending. Typing always works.
   - The mic never records the interviewer.
4. **Delivery:** each spoken answer shows its length, pace, fillers and long pauses. These also
   appear on the session page and the feedback report.
5. **Listening back:**
   - The feedback report has **Listen to feedback**.
   - Coach replies have **Read aloud**.
   - If you turned on keeping audio, History and Feedback can replay your answers.
6. **Settings → Privacy:**
   - Keeping your answer audio is off by default.
   - It shows a count of saved audio, and **Delete all** removes it.
   - Audio, speech to text and voices all stay on your machine. Only text goes to the AI provider.

Both speech services are local Python sidecars in `sidecars/`, managed by the app.

## Screenshots

In `docs/milestones/M5/`:

- [Voice review](M5/27-live-voice-review.png)
- [Interviewer voice](M5/29-live-interviewer-voice.png)
- [Speech settings](M5/28-settings-speech.png)
- [Voices](M5/30-settings-voices.png)
- [Privacy](M5/31-settings-privacy.png)
- [History replay](M5/32-history-replay.png)

## Decisions (accepted with the recommended option, per your instruction)

- **D-244:** no model or voice is ever downloaded automatically. You press Download.
- **D-247:** speech defaults are model `small` and device auto, with start at launch off and
  keep audio off.
- **D-262:** Download voice offers en_US-lessac-medium (the default), ryan or amy.
- **D-263:** the wireframe's two privacy checkboxes are merged into one setting, "Keep the audio
  of my answers".
- **D-261:** answers with no saved audio show no replay player.

## Numbers

- Features done: 2 of 2.
- Tests: 2,112 Vitest, 38 Playwright and 55 pytest, none skipped.
- Full `test:all`: 29.8 s against the 300 s budget, green twice in a row.
- No real models, microphone or AI in the tests. The live checks are opt-in: `npm run smoke:stt`
  passed on your GPU, and there is also `npm run smoke:tts`.

## Next milestone

M6: company research agents with cited, dated briefs per role, and the STAR story bank.
