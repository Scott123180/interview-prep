---
session: 2026-12-09-behavioral-hiring-manager
graded: 2026-12-09T16:35:00.000Z
level: { id: senior_em, name: Senior EM }
rubric: { id: behavioral-em, name: Behavioral (engineering managers) }
ai: { provider: claude, model: claude-opus-5-5, effort: high }
signal: lean-hire
summary: Clear incident leadership with numbers. The ambiguity story needs a result.
dimensions:
  - { id: structure, name: Structure (STAR), score: 4, comment: Clear order with a result., evidence: ["We rolled back in 22 minutes."] }
  - { id: specifics, name: Specifics and metrics, score: 4, comment: Error rate, time to recovery and a threshold., evidence: ["our payment error rate jumped to 4 percent"] }
  - { id: ownership, name: Ownership, score: 4, comment: You ran the review and the fix., evidence: ["I ran the blameless review"] }
  - { id: leadership, name: Leading people, score: 4, comment: You assigned an incident lead., evidence: ["I made Priya incident lead"] }
  - { id: concision, name: Concision, score: 3, comment: Tight answers., evidence: [] }
  - { id: delivery, name: Delivery, score: 3, comment: Steady., evidence: [] }
questions:
  - number: 1
    id: behavioral-led-incident
    title: Leading a production incident
    score: 4
    comment: Roles, cadence and a measured result. Add what you learned as a manager.
    strengths: [Named an incident lead, Numbers for impact and recovery, A lasting fix]
    gaps: [Little on how the team felt afterwards]
    highlights:
      - { quote: "I made Priya incident lead, took communications myself and posted updates every 15 minutes", kind: strong, note: "" }
      - { quote: "We rolled back in 22 minutes.", kind: strong, note: "" }
    outline:
      - { label: Situation, text: Canary rollout raised payment errors to 4 percent }
      - { label: Action, text: Incident lead assigned; updates every 15 minutes; rollback }
      - { label: Result, text: Recovered in 22 minutes; automatic rollback at 1 percent; no repeat in six months }
  - number: 2
    id: behavioral-unclear-requirements
    title: Delivering with unclear requirements
    score: 3
    comment: Good thin-slice instinct; say what the partners changed and how it landed.
    strengths: [Shipped a first version fast]
    gaps: [No result]
    highlights:
      - { quote: "we shipped a thin first version in two weeks", kind: strong, note: "" }
    outline:
      - { label: Situation, text: Partner dashboard with no spec }
      - { label: Result, text: "[add: partner adoption after launch]" }
next_steps:
  - Add a result to the ambiguity story.
  - Keep the incident story as your go-to for leadership under pressure.
quotes: { repaired: 0, dropped: 0 }
---
<!-- Generated from the front matter above, which is what the app reads. Edits below are not read back. -->
# Feedback report · Behavioral mock

**Hiring signal:** Lean hire at Senior EM
