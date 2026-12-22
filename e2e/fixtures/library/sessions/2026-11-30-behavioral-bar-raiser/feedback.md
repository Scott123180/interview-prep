---
session: 2026-11-30-behavioral-bar-raiser
graded: 2026-11-30T17:30:00.000Z
level: { id: senior_em, name: Senior EM }
rubric: { id: behavioral-em, name: Behavioral (engineering managers) }
ai: { provider: claude, model: claude-opus-5-5, effort: high }
signal: lean-no
summary: You fix problems yourself instead of leading people through them. The incident story has no roles and no result.
dimensions:
  - { id: structure, name: Structure (STAR), score: 2, comment: The result trails off., evidence: ["Things got sorted out in the end."] }
  - { id: specifics, name: Specifics and metrics, score: 2, comment: No duration or impact numbers., evidence: [] }
  - { id: ownership, name: Ownership, score: 3, comment: You stepped in quickly., evidence: ["I jumped in and started looking at the logs myself"] }
  - { id: leadership, name: Leading people, score: 2, comment: Nobody coordinated while you debugged., evidence: ["Honestly, nobody."] }
  - { id: concision, name: Concision, score: 3, comment: Short answers., evidence: [] }
  - { id: delivery, name: Delivery, score: 3, comment: Plain and direct., evidence: [] }
questions:
  - number: 1
    id: behavioral-led-incident
    title: Leading a production incident
    score: 2
    comment: You debugged alone while the team waited. Say who led, who communicated, and what the impact was.
    strengths: [You acted fast]
    gaps: [No incident roles, No impact or duration, Vague result]
    highlights:
      - { quote: "I jumped in and started looking at the logs myself", kind: vague, note: A senior EM sets roles before debugging. }
      - { quote: "Things got sorted out in the end.", kind: vague, note: Give the time to recovery. }
    outline:
      - { label: Situation, text: Checkout down on a Friday evening }
      - { label: Action, text: "[add: who you made incident lead and how updates went out]" }
      - { label: Result, text: "[add: minutes to recovery and the follow-up you drove]" }
  - number: 2
    id: behavioral-outside-your-area
    title: Owning a problem outside your area
    score: 3
    comment: Good instinct; say how you got the data team to own the fix.
    strengths: [Unblocked your team]
    gaps: [No lasting fix with the owners]
    highlights:
      - { quote: "I wrote a retry script for them and handed it over", kind: strong, note: "" }
    outline:
      - { label: Situation, text: Nightly export failing and blocking reports }
      - { label: Result, text: "[add: failures per week after the hand-over]" }
next_steps:
  - Retell the incident story with roles, timeline and time to recovery.
  - Practice two more ownership questions and end each with a number.
quotes: { repaired: 0, dropped: 0 }
---
<!-- Generated from the front matter above, which is what the app reads. Edits below are not read back. -->
# Feedback report · Behavioral mock

**Hiring signal:** Lean no at Senior EM
