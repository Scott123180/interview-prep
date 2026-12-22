# UI: Feedback report (007)

## /feedback/:id (wireframe `feedback`) — inside the app layout

- `h1` "<Type> mock — <Mon D>" (e.g. "Behavioral mock — Dec 21"); facts list (labelled "About
  this session"): persona, level, N questions, duration, status (Completed / Ended early /
  Interrupted / In progress). Hint: "Transcript: <code>session.md path</code>".
- **Blocked** (`blocked` set): `p.notice-warning` with the reason; links "Back to Practice"
  (and "Back to the interview" when the session is running).
- **None**: card "Feedback report" with "Grades with <model> (<provider>, <effort> effort) against
  the <rubric> rubric. Your answers are sent to <provider>; your scratchpad is not." and primary
  button "Grade this session". Arriving with router state `{ grade: true }` (from the live screen)
  starts grading at once instead (D-098).
- **Grading**: `role="status"` panel "Grading your answers…" with "Step N of 4: <step label>"
  (Preparing the transcript, Grading with <model>, Checking quotes against your answers, Saving
  the report), an indeterminate `<progress aria-label="Grading progress">`, and "This can take a
  few minutes. You can leave this page; the report is saved when it is done."
- **Failure**: `role="alert"` with the plain message; primary button "Try again" (same request).
- **Invalid file**: `role="alert"` "<file>: <field>: <message>" and "Grade again" (confirm).
- **Ready**:
  - `p.ai-label`: "AI-inferred · Rubric: <name> · Graded by <model> (<provider>, <effort> effort)
    on <date>".
  - "Hiring signal" card: ordered list (labelled "Hiring signal scale") of the six steps; the
    chosen one has `aria-current="true"`, a highlight and a visually hidden "(this session)"; then
    the visible line "<Signal> at <level name>" and the summary.
  - "Rubric scores" card: per dimension a row: name, a bar (`role="img"` "<name>: <n> out of 5"), the number;
    a `details` "Evidence" with the comment and quotes.
  - One `details` per answered question: summary "Q<n> · <title>" and "<score>/5"; open when score <
    4. Inside: "Your answer" paragraphs with `mark.hl-strong|hl-vague|hl-filler` + visible kind
    label; legend; "Highlights" list (kind: quote — note) for notes; "Strengths", "Gaps", "Coach"
    comment; "Stronger outline" (`ol`: **label:** text); actions "Retry this question" (primary on
    the lowest-scoring question, else normal) and "Open question" (hidden when the question is gone).
  - "Next steps" card: `ol` of steps, hint "Adding steps to your prep plan arrives with the coach
    in M4."
  - Footer: "Report saved to <code>feedback.md path</code>"; button "Grade again" → inline confirm
    "Replace the current report? This grades the session again." with "Replace" and "Cancel";
    link "Practice again" (006's `{ setup }` state).
- Retry link: `/practice?question=<id>` with router state `{ setup: { ...session setup, source:
  { kind: question, question: id }, length: { kind: questions, count: 1 }, feedback: end } }`; a
  missing question → `/practice` with the setup's source `{ kind: category }`.

## Live screen (006) changes

- "End interview" (after confirm) and "See your session" navigate to `/feedback/:id` with state
  `{ grade: true }`; the link text becomes "See your feedback".

## Practice (006) change

- "After each answer" stays disabled with the note "Coming in a later feature" (D-092).
