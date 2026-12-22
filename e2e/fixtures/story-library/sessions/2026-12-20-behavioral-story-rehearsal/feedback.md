---
session: 2026-12-20-behavioral-story-rehearsal
graded: 2026-12-20T17:08:00.000Z
level: { id: senior_em, name: Senior EM }
rubric: { id: behavioral-em, name: Behavioral (engineering managers) }
ai: { provider: claude, model: claude-opus-5-5, effort: high }
signal: hire
summary: A clear, well-ordered incident story with a measured result. Name the six months without a repeat incident.
dimensions:
  - { id: structure, name: Structure (STAR), score: 4, comment: Situation to result in order., evidence: ["I was the on-call manager"] }
  - { id: specifics, name: Specifics and metrics, score: 4, comment: 30% failing and 42 minutes are concrete., evidence: ["checkout recovered in 42 minutes"] }
  - { id: ownership, name: Ownership, score: 4, comment: You ran the review yourself., evidence: ["I ran the review the next week"] }
  - { id: leadership, name: Leading people, score: 4, comment: Roles first, logs second., evidence: ["I named an incident lead and a communications lead"] }
  - { id: concision, name: Concision, score: 4, comment: Under two minutes., evidence: [] }
  - { id: delivery, name: Delivery, score: 3, comment: Plain sentences., evidence: [] }
questions:
  - number: 1
    id: behavioral-outside-your-area
    title: Owning a problem outside your area
    score: 4
    comment: Strong. End on the six months without a repeat incident.
    strengths: [Roles set in the first five minutes, A measured recovery time]
    gaps: [The lasting result came only after a follow-up]
    highlights:
      - { quote: "I named an incident lead and a communications lead in the first five minutes", kind: strong, note: "" }
    outline:
      - { label: Situation, text: Checkout down during a sale; 30% of orders failing }
      - { label: Action, text: Incident and communications leads named; updates every 15 minutes }
      - { label: Result, text: "Recovered in 42 minutes; no repeat incident in six months" }
story:
  slug: incident-command-checkout
  title: Taking command of the checkout outage
  points:
    - { label: Situation, text: "Checkout went down on a Friday evening during a sale; about 30% of orders were failing.", landed: true, note: You set the scene in one sentence. }
    - { label: Task, text: As the on-call manager I had to restore checkout and keep support and leadership informed., landed: true, note: "" }
    - { label: Action, text: "I named an incident lead and a communications lead in the first five minutes, posted updates every…", landed: true, note: The roles came first this time. }
    - { label: Result, text: "Checkout recovered in 42 minutes. I ran the review the next week; config changes now need a second…", landed: true, note: "" }
    - { label: Metric, text: 42 minutes to recovery, landed: true, note: "" }
    - { label: Metric, text: 0 repeat incidents in 6 months, landed: false, note: You did not mention the six months. }
next_steps:
  - Close the story on the six months without a repeat incident.
  - Rehearse a second ownership story that is not an incident.
quotes: { repaired: 0, dropped: 0 }
---
<!-- Generated from the front matter above, which is what the app reads. Edits below are not read back. -->
# Feedback report · Behavioral mock

**Hiring signal:** Hire at Senior EM
