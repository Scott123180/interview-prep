---
id: coding-safe-queen-layouts
title: Count safe layouts of n queens
category: coding
subcategory: backtracking
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [backtracking, pruning, bit-manipulation]
why_asked: "The classic pruning problem: place one queen per row and track attacked columns and diagonals in sets or bitmasks."
signals:
  - Places one queen per row
  - Tracks columns and both diagonals (r - c and r + c) in O(1) checks
  - Optionally uses bitmasks for speed
  - Explains why the search is far below n!
pitfalls:
  - Checks the whole board for each placement, O(n) per check
  - Confuses the two diagonal keys
  - Counts mirror layouts as the same when the statement counts them separately
follow_ups:
  - Return one layout.
  - Use symmetry to halve the work.
references:
  - title: Eight queens puzzle
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Eight_queens_puzzle
    accessed: 2026-12-31
  - title: Backtracking
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Backtracking
    accessed: 2026-12-31
coding:
  signature: "queenLayouts(n: int) -> int"
  todo: "Return the number of ways to place n non-attacking queens on an n × n board."
  examples:
    - { args: [4], expected: 2 }
    - { args: [1], expected: 1 }
  hidden:
    - { name: "two", args: [2], expected: 0 }
    - { name: "three", args: [3], expected: 0 }
    - { name: "five", args: [5], expected: 10 }
    - { name: "six", args: [6], expected: 4 }
    - { name: "eight", args: [8], expected: 92 }
    - { name: "nine", args: [9], expected: 352 }
    - { name: "ten", args: [10], expected: 724 }
  constraints:
    - "1 ≤ n ≤ 10"
  hints:
    - "Every row holds exactly one queen. What do you need to know to place the queen of the next row?"
    - "Go row by row; for each column, check that its column and both diagonals are free, place, recurse, then remove."
    - "def go(r): if r == n: count += 1; return; for c in range(n): if c in cols or r - c in d1 or r + c in d2: continue; add; go(r + 1); remove"
    - "Bitmasks make the check one AND: free = ~(cols | d1 | d2) & full, shifting the diagonal masks by one per row."
  complexity: { time: "O(n!) in the worst case, far less with pruning", space: "O(n)" }
---
Return the number of ways to place n chess queens on an n × n board so that no two share a row, column or diagonal. Layouts that are mirror images or rotations count separately.

```
n = 4
->  2

n = 1
->  1
```
