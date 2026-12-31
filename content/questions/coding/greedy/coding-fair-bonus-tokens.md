---
id: coding-fair-bonus-tokens
title: Fewest tokens when better scores get more
category: coding
subcategory: greedy
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [greedy, two-pass]
why_asked: A two-pass greedy where each pass enforces one side of the rule; proving the combination is minimal is the interview.
signals:
  - Gives everyone one token, then a left-to-right pass for left neighbors
  - Then a right-to-left pass taking the max for right neighbors
  - Explains why the max of both passes is minimal
  - O(n) time
pitfalls:
  - Does a single pass and misses falling runs
  - Gives more tokens to equal neighbors
follow_ups:
  - Use O(1) extra space by counting runs.
  - Employees sit in a circle. What changes?
references:
  - title: Greedy algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Greedy_algorithm
    accessed: 2026-12-31
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
coding:
  signature: "fewestTokens(scores: int[]) -> int"
  todo: "Return the fewest tokens so each person gets ≥ 1 and a higher score than a neighbor means more tokens."
  examples:
    - { args: [[1, 0, 2]], expected: 5 }
    - { args: [[1, 2, 2]], expected: 4 }
  hidden:
    - { name: "one person", args: [[5]], expected: 1 }
    - { name: "equal scores", args: [[3, 3, 3]], expected: 3 }
    - { name: "rising", args: [[1, 2, 3, 4]], expected: 10 }
    - { name: "falling", args: [[4, 3, 2, 1]], expected: 10 }
    - { name: "peak", args: [[1, 3, 4, 5, 2]], expected: 11 }
    - { args: [[1, 3, 2, 2, 1]], expected: 7 }
    - { name: "long row", args: [[30, 5, 34, 29, 33, 29, 18, 35, 28, 17, 49, 37, 27, 9, 46, 34, 15, 10, 34, 44, 23, 48, 19, 32, 12, 17, 6, 10, 34, 9, 12, 32, 33, 42, 47, 48, 16, 12, 14, 11, 13, 39, 13, 26, 22, 21, 20, 2, 37, 15, 20, 6, 20, 13, 46, 45, 49, 41, 33, 14, 0, 14, 34, 36, 3, 11, 16, 4, 13, 35, 45, 34, 45, 0, 25, 15, 42, 15, 17, 16, 4, 22, 37, 32, 36, 19, 49, 26, 15, 24, 39, 36, 45, 41, 28, 5, 43, 12, 45, 29, 40, 21, 28, 9, 33, 39, 41, 37, 9, 4, 17, 50, 36, 2, 19, 39, 6, 43, 26, 2, 11, 32, 12, 47, 45, 20, 24, 38, 27, 33, 0, 3, 50, 48, 10, 13, 7, 15, 27, 8, 39, 11, 20, 37, 50, 34, 12, 3, 13, 9, 15, 5, 30, 33, 16, 3, 23, 41, 34, 36, 41, 32, 28, 18, 49, 6, 23, 25, 17, 26, 23, 19, 36, 9, 40, 38, 25, 8, 20, 18, 36, 24, 11, 31, 36, 49, 45, 6, 28, 36, 26, 28, 10, 14, 19, 11, 21, 15, 48, 5, 20, 31, 45, 0, 7, 5, 47, 8, 1, 7, 44, 15, 0, 46, 6, 2, 48, 11, 4, 47, 38, 47, 3, 1, 43, 24, 33, 0, 26, 18, 31, 17, 41, 26, 13, 14, 28, 18, 22, 41, 30, 0, 8, 39, 0, 31, 18, 0, 21, 4, 37, 18, 17, 24, 33, 0, 46, 8, 26, 1, 47, 40, 38, 49, 24, 46, 16, 12, 11, 12, 22, 34, 3, 45, 33, 6, 47, 25, 9, 18, 43, 29, 20, 40, 13, 17, 9, 41, 46, 24, 3, 5, 6, 40, 17, 11, 14, 43, 50, 19, 36, 22, 6, 47, 6, 50, 42, 4, 38, 46, 38, 1, 37, 28, 22, 11, 24, 18, 10, 16, 36, 25, 42, 5, 49, 45, 32, 1, 12, 36, 50, 15, 50, 13, 15, 6, 38, 29, 39, 30, 43, 22, 26, 37, 24, 48, 7, 32, 0, 11, 7, 1, 15, 9, 8, 34, 19, 50, 26, 44, 4, 19, 32, 40, 14, 10, 9, 12, 48, 43, 15, 28, 31, 37, 38, 18, 43, 42, 15, 37, 29, 43, 7, 5, 28, 47, 28, 26, 37, 21, 32, 45, 47, 39, 27, 0, 11, 42, 13, 15, 48, 49, 44, 6, 0, 6, 36, 43, 36, 49, 22, 32, 46, 34, 27, 28, 13, 2, 16, 8, 21, 27, 20, 24, 8, 20, 1, 37, 36, 30, 26, 43, 21, 43, 32, 45, 40, 17, 23, 4, 8, 5, 16, 16, 41, 23, 34, 13, 15, 35, 16, 43, 5, 2, 36, 13, 35, 41, 27, 20, 19, 26, 41, 14, 26, 12, 45, 38, 50, 45, 23, 27, 49, 29, 0, 28, 50, 38, 26, 29, 25, 17, 17, 35, 47, 27, 21, 32, 12, 23, 9, 36, 29, 18, 19, 6, 44, 7, 11, 40]], expected: 1009 }
  constraints:
    - "1 ≤ len(scores) ≤ 2 · 10⁴"
    - "0 ≤ scores[i] ≤ 2 · 10⁴"
  hints:
    - "The rule has two sides: compared with the left neighbor and with the right one. Could you satisfy each side separately?"
    - "Pass left to right: if someone beats their left neighbor, give them one more than that neighbor. Then pass right to left doing the same for right neighbors, keeping the larger value."
    - "tokens = [1] * n; for i in 1..n-1: if s[i] > s[i - 1]: tokens[i] = tokens[i - 1] + 1; for i from n-2 down to 0: if s[i] > s[i + 1]: tokens[i] = max(tokens[i], tokens[i + 1] + 1); return sum(tokens)"
  complexity: { time: "O(n)", space: "O(n)" }
---
Employees stand in a row with review scores. Each gets at least one token, and anyone with a higher score than an immediate neighbor must get more tokens than that neighbor. Return the fewest tokens needed.

```
scores = [1, 0, 2]
->  5

scores = [1, 2, 2]
->  4
```
