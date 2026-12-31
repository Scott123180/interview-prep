---
id: coding-wildcard-match
title: Match a filename against a wildcard pattern
category: coding
subcategory: dp
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [dp, strings, pattern-matching]
why_asked: A two-dimensional DP where the "*" case is easy to get wrong; it tests building the recurrence carefully before coding.
signals:
  - Defines M[i][j] = first i characters match first j pattern characters
  - "For \"*\": M[i][j - 1] (match nothing) or M[i - 1][j] (match one more)"
  - Handles a pattern of only stars and an empty name
  - O(m · n), or a greedy two-pointer with backtracking
pitfalls:
  - Backtracks exponentially without memoization
  - Lets "?" match an empty string
  - Forgets that leading stars can match nothing
follow_ups:
  - Add character classes like [abc].
  - Implement it greedily in O(1) extra space.
references:
  - title: Dynamic programming
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Dynamic_programming
    accessed: 2026-12-31
  - title: The Algorithm Design Manual, 3rd edition
    author: Steven S. Skiena
    publisher: Springer
    year: 2020
coding:
  signature: "wildcardMatch(name: string, pattern: string) -> bool"
  todo: "Return true if the whole name matches the pattern (\"?\" one char, \"*\" any run)."
  examples:
    - { args: ["report.txt", "*.txt"], expected: true }
    - { args: ["aa", "a"], expected: false }
  hidden:
    - { name: "star matches empty", args: ["", "*"], expected: true }
    - { name: "empty pattern", args: ["a", ""], expected: false }
    - { name: "both empty", args: ["", ""], expected: true }
    - { name: "question mark", args: ["cb", "?a"], expected: false }
    - { name: "middle star", args: ["adceb", "*a*b"], expected: true }
    - { name: "no match", args: ["acdcb", "a*c?b"], expected: false }
    - { name: "many stars", args: ["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaab", "*a*a*a*a*a*a*c"], expected: false }
    - { name: "long match", args: ["xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx", "*x?x*"], expected: true }
  constraints:
    - "0 ≤ len(name), len(pattern) ≤ 2000"
    - "name has no \"?\" or \"*\""
  hints:
    - "Look at the last pattern character. A letter or \"?\" must match the last name character. What can \"*\" do?"
    - "M[i][j]: a letter or \"?\" needs M[i - 1][j - 1] and a matching character; \"*\" gives M[i][j - 1] (empty) or M[i - 1][j] (one more character)."
    - "prev = [True] + [False] * m; for j: prev[j] = prev[j - 1] and p[j - 1] == \"*\"; for ch in name: cur = [False] * (m + 1); for j in 1..m: if p[j - 1] == \"*\": cur[j] = cur[j - 1] or prev[j] else: cur[j] = prev[j - 1] and p[j - 1] in (ch, \"?\"); prev = cur; return prev[m]"
  complexity: { time: "O(m · n)", space: "O(n)" }
---
A pattern uses "?" for exactly one character and "*" for any run of characters (including none). Return whether the pattern matches the whole name.

```
name    = "report.txt"
pattern = "*.txt"
->  true

name    = "aa"
pattern = "a"
->  false
```
