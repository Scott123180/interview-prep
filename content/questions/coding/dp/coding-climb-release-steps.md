---
id: coding-climb-release-steps
title: Ways to climb a staircase of releases
category: coding
subcategory: dp
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [dp, fibonacci]
why_asked: "The smallest dynamic-programming problem: it shows whether you can go from a slow recursion to a two-variable loop."
signals:
  - Writes the recurrence ways(n) = ways(n - 1) + ways(n - 2)
  - Iterates with two variables instead of recursing
  - Uses 64-bit integers for large n
  - States O(n) time, O(1) space
pitfalls:
  - Plain recursion with exponential time
  - Wrong base cases for n = 1 and n = 2
  - Overflows 32-bit integers
follow_ups:
  - You can also take 3 steps at a time.
  - Compute it in O(log n) with matrix powers.
references:
  - title: Dynamic programming
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Dynamic_programming
    accessed: 2026-12-31
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
coding:
  signature: "climbWays(n: int) -> long"
  todo: "Return the number of ways to climb n steps taking 1 or 2 at a time."
  examples:
    - { args: [2], expected: 2 }
    - { args: [3], expected: 3 }
  hidden:
    - { name: "one step", args: [1], expected: 1 }
    - { name: "four steps", args: [4], expected: 5 }
    - { name: "ten steps", args: [10], expected: 89 }
    - { name: "thirty steps", args: [30], expected: 1346269 }
    - { name: "large", args: [75], expected: 3416454622906707 }
    - { args: [45], expected: 1836311903 }
  constraints:
    - "1 ≤ n ≤ 75"
  hints:
    - "How can your last move reach stage n? What does that say about the stages before it?"
    - "The last move is from n - 1 or from n - 2, so ways(n) = ways(n - 1) + ways(n - 2). Fill it from the bottom up."
    - "a, b = 1, 1; for _ in range(n - 1): a, b = b, a + b; return b"
  complexity: { time: "O(n)", space: "O(1)" }
---
A release train moves up n stages, one or two stages at a time. Return how many different sequences of moves reach stage n exactly.

```
n = 2
->  2

n = 3
->  3
```
