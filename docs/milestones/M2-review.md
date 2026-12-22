# M2 review: AI providers and the first mock interview

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173.

1. **Settings → AI:** choose Claude or Gemini, the model and the effort for each job, then press
   **Test all**. This uses your signed-in `claude` and `agy`.
2. **Practice:** pick the type, level, persona, pushback, where the questions come from and the
   length, then start. You can also press "Practice this question" on any question.
3. **The live session:** type your answers. The interviewer streams its replies and asks up to 2
   follow-ups. There's a scratchpad and a STAR tracker, and you can pause or end early.
4. **The feedback report:** it opens when you end the session. It shows:
   - a hiring signal for your level, and rubric scores with quotes from what you said,
   - highlights on each answer, and a stronger outline built from your answer,
   - next steps, and Retry this question.
5. **History:** sessions by week, with filters and search across transcripts. Open a session for
   its transcript, scratchpad and report.
6. **Question detail:** shows every attempt at the question and compares two side by side.

Every session is a folder of Markdown files in your library, under `sessions/`. The report is
`feedback.md` in the same folder.

## Screenshots

In `docs/milestones/M2/`:

- [Practice](M2/04-practice.png)
- [Feedback report](M2/15-feedback-report.png)
- [History](M2/07-history.png)
- [Session](M2/14-history-session.png)
- [Attempts](M2/16-question-attempts.png)
- [Settings → AI](M2/10-settings.png)

## Decisions to look at (flagged `review`)

- **D-063:** your AI choices live in `~/.config/interview-prep/ai.yaml`, overriding the repo's
  `config/ai.yaml` one job at a time.
- **D-064:** Gemini is called as model family plus effort (for example `gemini-4-hydrogen` with
  `high`).
- **D-074:** Coach's pick is a placeholder until M4.
- **D-076:** "Practice this question" opens the setup filled in, rather than starting right away.
- **D-084, D-092:** "After each answer" feedback stays off. It needs a grading call between turns.
- **D-099:** the report doesn't have:
  - Listen and replay (M5),
  - Save as story (M6),
  - plan next steps and Debrief with coach (M4).
- **D-102 (waiver):** if you change the grader model at the moment a grade starts, the report may
  name the previous model.
- **D-104:** a History row opens its own session page instead of expanding in place.

## Blocked or deferred

Nothing is blocked. Trends is a placeholder until M8.

At the gate, one test that checked the address bar failed about one run in two under full load.
I fixed it to wait for the address to update, and the suite then passed 4 times in a row.

## Numbers

- Features done: 4 of 4.
- Tests: 1,031 Vitest and 22 Playwright, none skipped.
- Full `test:all`: 16 s, against the 300 s budget.
- No test calls a real model. `npm run smoke:ai` is an opt-in live check.

## Next milestone

M3: roles and your pipeline, a context inbox where you paste or drop notes and AI extracts what
matters, and practice tailored to a role.
