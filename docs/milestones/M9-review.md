# M9 review: polish

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173.

1. **Settings (025).**
   - **AI per job:** fits without a sideways scroll bar. On narrow windows each job stacks into
     its own block.
   - **Tests:** "Test model" and "Test all models" say what they send. Results read "Passed:
     Claude · Opus 5.5 answered in 1.2 s".
   - **Restore defaults:** for AI, speech to text and voices.
   - **Restart:** shown only when it helps.
   - **Downloads:** the speech model shows progress. Voices are English only, and picking one
     downloads it.
2. **Live answers (026).**
   - **One input:** only the input for the chosen answer mode is shown.
   - **Clearer labels:** "Words for this question", and the delivery section says "This answer"
     or "Last voice answer".
   - **Time to start answering:** a new measure in the live panel, the report, History and
     Trends.
   - **Sturdier grading:** see D-442.
3. **Coach dictation (027).** Coach › Message by: push to talk, hands free or typing.
4. **Small talk (028).** Practice › "Start with small talk". The interviewer opens with a short
   warm-up, and the report rates it separately from the interview score.
5. **Live feedback and hints (029).** In Practice, Feedback offers "After each answer" (a scored
   note per answer) and "Live coach hints". Every conversation interview has a Coach panel with
   "Ask the coach for a hint", which suggests a story from your bank.
6. **History (030).** Coach chats are listed and searchable, with a filter. Weeks read "plan week
   N", sessions that finished a plan item get a "Plan ✓" tag, and there's a Plan filter.
7. **Test reliability (031).** Screenshots run on a fixed date, and 5 flaky or date-bound tests
   are fixed.

## Screenshots

In `docs/milestones/M9/`:

- [Settings](M9/10-settings.png)
- [AI table, narrow](M9/30-settings-ai-narrow.png)
- [Voices](M9/32-settings-voices.png)
- [Voice answer sent](M9/28-live-voice-sent.png)
- [Coach by voice](M9/51-coach-voice.png)
- [Small talk](M9/52-live-small-talk.png)
- [Small talk report](M9/53-small-talk-report.png)
- [Answer note](M9/54-live-answer-note.png)
- [Coach hint](M9/55-live-coach-hint.png)
- [History plan weeks](M9/56-history-plan-weeks.png)
- [History coach chats](M9/57-history-coach-chats.png)

## Decisions to look at (flagged `review`)

- **Settings:**
  - D-434: Restore defaults asks to confirm and has no undo. It never touches your library,
    privacy settings or downloaded voices.
  - D-435: Restart shows only when the engine is missing or has failed.
  - D-436: the AI table stacks below 48rem.
  - D-437: the "Test model" wording.
- **Grading failure (D-442):** the likely cause of the Dec 30 error is the answer format's item
  caps. The model couldn't fit them, and the Claude CLI returned plain text. Caps are now applied
  after reading, the app also reads JSON wrapped in text, grading retries once, and a failure
  shows its technical detail.
- **Time to start:**
  - D-443: measured in every behavioral-layout session.
  - D-444: it stops at the mic press, the first typed character, or the first heard word.
  - D-476: hints don't pause it.
- **Coach:**
  - D-453: the coach opens on push to talk, or on typing when a message is prefilled.
  - D-457: one input at a time, where the wireframe shows two side by side.
  - D-462: three review fixes.
- **Small talk:**
  - D-463 and D-466: only before conversation rounds, and only round 1 of a loop.
  - D-464: off by default.
  - D-465: it doesn't count toward any metrics.
  - D-468: at most two replies.
  - D-471: the report section isn't read aloud.
- **Hints and notes:**
  - D-473: behavioral hints don't lower scores.
  - D-474: notes come from the Grader job, which can be slow, but only the note waits.
  - D-475: both options are offered for conversation rounds only, not design, coding or loops.
- **History:**
  - D-484: coach rows show a message count, not a duration.
  - D-487: no "archived plan" group.
- **Tests:**
  - D-494: the screenshot clock is Wed 2026-12-30 09:00 New York time.
  - D-503: the failing test from D-376 can't be named. The races fixed in 031, or the Coach test
    fixed in 028, are the likely causes.

Known: in the Settings screenshot, the AI table's speech-to-text row still reads "Checking…"
while the section below reads Ready. The capture runs before that row updates.

## Blocked or deferred

Nothing blocked. M10 needs Podman, which is installed and runs rootless (D-432).

## Numbers

- **Features done:** 7 of 7 (025 to 031).
- **Tests:** 3,126 Vitest and 82 Playwright, plus the sidecar pytest suites, none skipped.
- **Full `test:all`:** 44.5 s and 44.8 s against the 300 s budget, green twice in a row.
- **Screenshots:** all 59 captures green twice in a row.

## Next milestone

M10: a much bigger, sourced question bank and coding problem set, code that runs in containers
in many languages, and the coding screen wireframe for your review.
