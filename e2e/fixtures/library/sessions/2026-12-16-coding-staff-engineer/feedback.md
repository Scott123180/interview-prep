---
session: 2026-12-16-coding-staff-engineer
graded: 2026-12-16T15:45:00.000Z
level: { id: senior, name: Senior }
rubric: { id: coding, name: Coding }
ai: { provider: claude, model: claude-opus-5-5, effort: high }
signal: hire
summary: A clean one-pass solution with the right complexity, tested on duplicates. One hint early in the code phase.
dimensions:
  - { id: understanding, name: Problem understanding, score: 4, comment: Asked about reuse and units before coding., evidence: ["Can the same payment be used twice"] }
  - { id: approach, name: Approach and complexity, score: 4, comment: Brute force first, then the hash map with correct bounds., evidence: ["one pass in O(n) time and O(n) space"] }
  - { id: code-quality, name: Code quality, score: 4, comment: Short and readable; the map name could say what it holds., evidence: [] }
  - { id: correctness, name: Correctness and testing, score: 4, comment: All visible and hidden tests pass; the duplicate case was checked by hand., evidence: ["two payments of 500 for a refund of 1000"] }
  - { id: communication, name: Communication, score: 3, comment: Clear, with one long silence while coding., evidence: [] }
  - { id: independence, name: Independence, score: 4, comment: One hint, used well., evidence: [] }
questions:
  - number: 1
    id: coding-two-payments
    title: Find two payments that add up to a refund
    score: 4
    comment: Strong solution. Think out loud while you code so the interviewer never has to ask.
    strengths: [Brute force first, Checked duplicates]
    gaps: [A silent stretch while coding]
    highlights:
      - { quote: "one pass in O(n) time and O(n) space", kind: strong, note: "" }
    outline:
      - { label: Clarify, text: No reuse of a payment; whole cents }
      - { label: Approach, text: Hash map from amount to index in one pass }
      - { label: Test, text: Duplicates like 500 + 500 and no-pair cases }
coding:
  language: python
  tests: { status: completed, passed: 2, total: 2, hidden: { passed: 7, total: 7 } }
  hints:
    - { rung: 1, at: 700, text: "For each payment, which other amount would complete the refund?" }
  cap: 4
  complexity: Stated O(n) time and O(n) space for the map, correctly, after comparing with the O(n²) brute force.
  comments:
    - { line: 2, comment: "Name the map by what it holds, like index_by_amount." }
    - { line: 6, comment: "Storing the index after the lookup handles equal amounts: good." }
  phases:
    - { id: clarify, name: Clarify, budget: 300, used: 240, reached: true, comment: Two sharp questions. }
    - { id: approach, name: Approach, budget: 300, used: 320, reached: true, comment: Brute force then the map, with complexity. }
    - { id: code, name: Code, budget: 1200, used: 820, reached: true, comment: Quick and clean after one hint. }
    - { id: test, name: Test, budget: 420, used: 420, reached: true, comment: Ran the examples and submitted. }
    - { id: complexity, name: Complexity, budget: 180, used: 180, reached: true, comment: Correct. }
    - { id: wrap-up, name: Wrap-up, budget: 300, used: 300, reached: true, comment: Sensible extensions. }
next_steps:
  - Narrate each line as you write it in the next coding round.
  - Practice one medium graph problem without hints.
quotes: { repaired: 0, dropped: 0 }
---
<!-- Generated from the front matter above, which is what the app reads. Edits below are not read back. -->
# Feedback report · Coding mock
