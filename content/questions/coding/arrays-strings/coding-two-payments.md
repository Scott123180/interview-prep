---
id: coding-two-payments
title: Find two payments that add up to a refund
category: coding
subcategory: arrays-strings
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [arrays, hash-map]
why_asked: "The classic first coding question: interviewers watch you move from the O(n²) pair check to a hash map, and test the edges."
signals:
  - "Starts with a brute-force O(n^2) solution and states its cost"
  - Improves to O(n) with a hash map of amounts already seen
  - Handles two equal payments and the no-solution case
  - Explains the time and space trade-off
  - Writes a few small tests
follow_ups:
  - What if you need every pair, not just one?
  - What if the list is already sorted?
  - What if the refund is made of three payments?
  - What if the list doesn't fit in memory?
pitfalls:
  - "Uses the same payment twice"
  - "Sorts and loses the original indices"
  - "Stops at the brute force without stating its cost"
references:
  - title: "Data Structures and Algorithms Introduction"
    publisher: "Hello Interview"
    url: https://www.hellointerview.com/learn/code
    accessed: 2026-12-31
  - title: "Hash table"
    publisher: "Wikipedia"
    url: https://en.wikipedia.org/wiki/Hash_table
    accessed: 2026-12-31
coding:
  signature: "twoPayments(payments: int[], refund: int) -> int[]"
  todo: "Return [i, j] for two payments adding up to refund, or []."
  examples:
    - { args: [[1250, 399, 5000, 850, 2100], 2100], expected: [0, 3] }
    - { args: [[100, 200], 50], expected: [] }
  hidden:
    - { name: "equal amounts", args: [[500, 500], 1000], expected: [0, 1] }
    - { name: "no payments", args: [[], 10], expected: [] }
    - { name: "one payment", args: [[1], 2], expected: [] }
    - { args: [[300, 700, 1000], 1000], expected: [0, 1] }
    - { args: [[5, 75, 25], 100], expected: [1, 2] }
    - { args: [[1, 2, 3, 4, 5], 9], expected: [3, 4] }
    - { name: "zero refund", args: [[0, 7, 0], 0], expected: [0, 2] }
  constraints:
    - "0 ≤ len(payments) ≤ 10⁵"
    - "Amounts are whole cents ≥ 0"
    - "At most one pair adds up to the refund in the tests; the order of the two indices does not matter"
  hints:
    - "For each payment, which other amount would complete the refund?"
    - "Remember the payments you have already seen in a hash map from amount to index, so each lookup is constant time."
    - "seen = {}; for j, x in enumerate(payments): if refund - x in seen: return [seen[refund - x], j]; seen[x] = j; return []"
  complexity: { time: "O(n)", space: "O(n)" }
  compare: unordered
---
You are given a list of payment amounts in cents and a refund amount. Return the indices of two different payments that add up exactly to the refund, or an empty result if there are none.

```
payments = [1250, 399, 5000, 850, 2100], refund = 2100  ->  [0, 3]
```

Start with any correct solution, then make it run in linear time.
