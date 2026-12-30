---
id: 2026-12-16-coding-staff-engineer
started: 2026-12-16T15:00:00.000Z
ended: 2026-12-16T15:38:00.000Z
status: completed
type: coding
level: senior
persona: staff-engineer
pushback: medium
feedback: end
length: { minutes: 45 }
source: { kind: question, question: coding-two-payments }
ai: { provider: claude, model: claude-opus-5-5, effort: low }
paused_ms: 0
questions: [coding-two-payments]
coding:
  language: python
  phase: wrap-up
  timeline:
    - { phase: clarify, at_ms: 0 }
    - { phase: approach, at_ms: 240000 }
    - { phase: code, at_ms: 560000 }
    - { phase: test, at_ms: 1380000 }
    - { phase: complexity, at_ms: 1800000 }
    - { phase: wrap-up, at_ms: 1980000 }
  hints:
    - { rung: 1, at_ms: 700000, text: "For each payment, which other amount would complete the refund?", source: prepared }
  nudges: [1100000]
  runs: 3
  last_run:
    mode: submit
    language: python
    status: completed
    message: null
    passed: 2
    total: 2
    hidden_passed: 7
    hidden_total: 7
    output: ""
    duration_ms: 41
    at_ms: 1700000
    auto: false
    tests:
      - { name: Example 1, input: "[1250, 399, 5000, 850, 2100], 2100", expected: "[0, 3]", actual: "[0, 3]", passed: true, stdout: "", error: null, ms: 0.02 }
      - { name: Example 2, input: "[100, 200], 50", expected: "[]", actual: "[]", passed: true, stdout: "", error: null, ms: 0.01 }
  final:
    mode: submit
    language: python
    status: completed
    message: null
    passed: 2
    total: 2
    hidden_passed: 7
    hidden_total: 7
    output: ""
    duration_ms: 41
    at_ms: 1700000
    auto: false
    tests:
      - { name: Example 1, input: "[1250, 399, 5000, 850, 2100], 2100", expected: "[0, 3]", actual: "[0, 3]", passed: true, stdout: "", error: null, ms: 0.02 }
      - { name: Example 2, input: "[100, 200], 50", expected: "[]", actual: "[]", passed: true, stdout: "", error: null, ms: 0.01 }
---
# Coding mock interview

## Question 1 · Find two payments that add up to a refund

**Interviewer:** Hi, thanks for joining. Today's problem: find two payments that add up to a refund. What would you like to clarify first?

**You:** Can the same payment be used twice, and are amounts always whole cents? I'll assume no and yes.

**Interviewer (follow-up):** Both right. How would you approach it?

**You:** Brute force checks every pair in O(n squared). With a hash map from amount to index I can do one pass in O(n) time and O(n) space.

**Interviewer (follow-up):** Go ahead and code it.

**You:** I keep a map of amounts I've seen; for each payment I look up the refund minus it.

**Interviewer (follow-up):** What are you thinking right now?

**You:** Checking the duplicate case, like two payments of 500 for a refund of 1000. Storing the index after the lookup handles it.

**Interviewer (follow-up):** All tests pass. What is the final complexity?

**You:** O(n) time and O(n) space for the map.

**Interviewer (follow-up):** What would you change with more time?

**You:** Return every pair, not just the first, and validate negative amounts.

## Closing

**Interviewer:** Thanks, that's our time. Nice work today.
