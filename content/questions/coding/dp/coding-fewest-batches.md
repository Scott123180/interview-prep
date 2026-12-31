---
id: coding-fewest-batches
title: Fewest API calls to fetch exactly N items
category: coding
subcategory: dp
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [dynamic-programming]
why_asked: "The change-making problem in disguise: it tests showing that greedy fails and building a bottom-up table instead."
signals:
  - Shows why the greedy approach fails, with a counterexample
  - Defines the subproblem and the recurrence clearly
  - Writes a bottom-up solution in O(N x k) time and O(N) space
  - "Handles impossible targets and N = 0"
  - Can reconstruct which batches were used
follow_ups:
  - How do you return the actual batches?
  - What if each batch size has a different cost?
  - What if N is a billion?
  - How would you count the number of different ways instead?
pitfalls:
  - "Takes the largest batch first, which fails for sizes like 1, 3 and 4"
  - "Recurses without memoizing"
  - "Returns 0 instead of -1 for an impossible target"
references:
  - title: "Change-making problem"
    publisher: "Wikipedia"
    url: https://en.wikipedia.org/wiki/Change-making_problem
    accessed: 2026-12-31
  - title: "Introduction to Algorithms, 4th edition"
    author: "Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein"
    publisher: "MIT Press"
    year: 2022
coding:
  signature: "fewestCalls(sizes: int[], n: int) -> int"
  todo: "Return the fewest calls to fetch exactly n items, or -1."
  examples:
    - { args: [[1, 5, 12, 25], 29], expected: 3 }
    - { args: [[5, 12], 7], expected: -1 }
  hidden:
    - { name: "nothing to fetch", args: [[1], 0], expected: 0 }
    - { name: "impossible", args: [[2], 3], expected: -1 }
    - { args: [[1, 5, 12, 25], 100], expected: 4 }
    - { args: [[3, 7], 11], expected: -1 }
    - { args: [[3, 7], 13], expected: 3 }
    - { name: "greedy fails", args: [[1, 5, 12, 25], 60], expected: 4 }
    - { name: "larger target", args: [[186, 419, 83, 408], 6249], expected: 20 }
  constraints:
    - "1 ≤ len(sizes) ≤ 12"
    - "1 ≤ sizes[i] ≤ 10⁴"
    - "0 ≤ n ≤ 10⁴"
  hints:
    - "Greedy fails. If you knew the fewest calls for every smaller total, could you get the answer for n?"
    - "Let best[t] be the fewest calls for exactly t items: best[0] = 0, and best[t] = 1 + min(best[t - s]) over the sizes s ≤ t."
    - "best = [0] + [inf] * n; for t in 1..n: for s in sizes: if s <= t: best[t] = min(best[t], best[t - s] + 1); return best[n] if best[n] < inf else -1"
  complexity: { time: "O(n · k) for k sizes", space: "O(n)" }
---
An API returns items in fixed batch sizes, for example 1, 5, 12 and 25 items per call. Each call returns exactly one batch. Given a target N, return the fewest calls needed to fetch exactly N items, or -1 if it cannot be done.

```
sizes = [1, 5, 12, 25], N = 29  ->  3    (12 + 12 + 5)
sizes = [5, 12],        N = 7   ->  -1
```

Always taking the biggest batch first does not work: for N = 29 it needs five calls.
