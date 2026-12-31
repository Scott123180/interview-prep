# Quickstart: Live answer polish

## Automated

```bash
npm run test:changed                          # while working
npx playwright test e2e/voice.spec.ts         # live screen journey (headless)
npx playwright test e2e/feedback.spec.ts e2e/trends.spec.ts
npm run test:all                              # before done (< 300 s, zero skips)
```

## Manual check (optional, real app)

1. `npm run dev`, open Practice, start a 1-question behavioral session with Push to talk.
   Only the microphone panel shows; choose Typing under "Answer by": only the typed box shows.
2. Wait about 5 s after the question appears (and finishes speaking, if the voice is on), then
   press the mic and answer. After sending, the Answer shape panel shows "Words for this question:
   N", "Last voice answer · Question 1" and "Time to start, last answer: 5 s" (about).
3. End and grade. The Delivery card shows "Average time to start … · longest … (Question 1)".
   `session.md` has `time_to_start:`.
4. History › Trends shows a "Time to start" tile.
5. Grading failure detail: with the fake provider scripted to answer prose twice, the feedback
   screen shows the message, Try again and a closed "Technical detail" disclosure.
