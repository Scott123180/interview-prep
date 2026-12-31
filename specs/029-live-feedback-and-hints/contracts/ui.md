# UI contract: Live feedback and coach hints

## Practice setup (`/practice?tab=all`)

- Feedback radio group: "At the end", "After each answer", "Live coach hints". For system design, coding and full loop the last two are disabled with hints "Design rounds and full loops are graded at the end." / "Coding rounds have their own hint ladder." Switching to such a type resets to "At the end".
- Privacy line adds: after-each → "Notes after each answer send the question and your answers to the provider set for the Grader job."; always for conversation types → "A coach hint sends the question, your answers so far, your draft and your stories' titles, competencies and results to the provider set for the Coach job."

## Live behavioral side column

1. Answer shape (or the Small talk card)
2. Answer notes (only `after-each`): region "Answer notes"; list newest first; item "Question N · S/5" + text; waiting item "Grading answer N…"; failure item with reason and "Try again"; empty text "A note on each answer appears here a little after you send it."
3. Coach: region "Coach"; hints for the current question first, then earlier ones; item "Question N · m:ss" (+ tag "Offered automatically"), "Your story bank suggests: <title>" when a story, the text. Button "Ask the coach for a hint" / "Getting a hint…" / "No more hints for this question"; disabled reason as hint text ("Hints start with question 1.", "Paused.", "Wait for the interviewer's question.", "The interview has ended."); failure line role=alert; line "Hints are noted in the feedback report." and the privacy line.
4. Scratchpad

New notes and hints are announced through `role="status"` (polite).

## Feedback report

- Header facts: "Coach hints used: N" when N > 0.
- Per-question review: "Notes during the interview" list (score/5 and text) and "Coach hints used" list (time, "Suggested story: <title>", text).
