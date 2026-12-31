---
id: coding-equal-load-split
title: Split jobs into two equal loads
category: coding
subcategory: dp
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [dp, knapsack, subset-sum]
why_asked: "Subset sum in disguise: it checks that you reduce the problem to \"is half the total reachable\" and use a boolean DP."
signals:
  - Returns false at once for an odd total
  - Runs a boolean reachable-sums DP up to half the total
  - Iterates sums downward so each job is used once
  - O(n · total)
pitfalls:
  - Iterates sums upward and reuses jobs
  - Tries all 2ⁿ splits
  - Sorts and assigns greedily
follow_ups:
  - Split into k equal groups.
  - Minimize the difference instead.
references:
  - title: Subset sum problem
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Subset_sum_problem
    accessed: 2026-12-31
  - title: Knapsack problem
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Knapsack_problem
    accessed: 2026-12-31
coding:
  signature: "equalSplit(loads: int[]) -> bool"
  todo: "Return true if the jobs can be split into two groups with equal total."
  examples:
    - { args: [[1, 5, 11, 5]], expected: true }
    - { args: [[1, 2, 3, 5]], expected: false }
  hidden:
    - { name: "one job", args: [[2]], expected: false }
    - { name: "two equal jobs", args: [[7, 7]], expected: true }
    - { name: "odd total", args: [[1, 1, 1]], expected: false }
    - { name: "zeros", args: [[0, 0]], expected: true }
    - { args: [[3, 3, 3, 4, 5]], expected: true }
    - { name: "many jobs", args: [[57, 3, 91, 85, 24, 54, 91, 98, 52, 61, 32, 45, 77, 9, 62, 29, 2, 57, 79, 70, 93, 59, 57, 99, 69, 47, 99, 62, 6, 55, 96, 34, 6, 57, 99, 42, 5, 85, 87, 77, 92, 46, 58, 3, 89, 67, 2, 100, 32, 98, 4, 68, 61, 84, 6, 79, 18, 88, 61, 92, 81, 76, 20, 2, 21, 73, 33, 62, 54, 51, 90, 61, 86, 4, 28, 88, 41, 96, 72, 79, 35, 56, 63, 60, 34, 13, 16, 46, 51, 66, 36, 63, 46, 41, 44, 68, 68, 13, 22, 26, 99, 38, 51, 62, 58, 48, 71, 21, 8, 57, 32, 74, 87, 38, 72, 81, 46, 2, 56, 36, 51, 8, 96, 54, 50, 19, 56, 90, 61, 70, 27, 30, 77, 94, 94, 71, 78, 77, 85, 10, 96, 55, 71, 72, 34, 65, 38, 1, 56, 62, 88, 45, 46, 33, 37, 30, 63, 15, 76, 89, 7, 22, 87, 34, 67, 90, 78, 15, 42, 75, 84, 97, 14, 56, 73, 50, 85, 79, 82, 72, 23, 85, 29, 43, 72, 41, 8, 23, 16, 52, 14, 84, 98, 79, 87, 50, 50, 36, 4, 6]], expected: false }
    - { name: "large impossible", args: [[2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 101]], expected: false }
  constraints:
    - "1 ≤ len(loads) ≤ 200"
    - "0 ≤ loads[i] ≤ 100"
  hints:
    - "If both machines get the same total, what must one machine’s total be?"
    - "Find whether some subset sums to half the total. Track which sums are reachable, adding one job at a time."
    - "if total % 2: return False; half = total // 2; can = [True] + [False] * half; for x in loads: for s in range(half, x - 1, -1): can[s] = can[s] or can[s - x]; return can[half]"
  complexity: { time: "O(n · total)", space: "O(total)" }
---
Given job loads, return whether they can be divided between two machines so that both get exactly the same total.

```
loads = [1, 5, 11, 5]
->  true

loads = [1, 2, 3, 5]
->  false
```
