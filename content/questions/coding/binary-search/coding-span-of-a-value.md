---
id: coding-span-of-a-value
title: First and last position of a value
category: coding
subcategory: binary-search
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [binary-search, lower-bound]
why_asked: Two binary searches (lower and upper bound) on the same array; it checks you can adapt one template for both edges.
signals:
  - Runs a lower-bound search and an upper-bound search
  - Returns [-1, -1] when the value is absent
  - O(log n), not a linear scan from the first hit
  - Tests a value that fills the whole list
pitfalls:
  - Finds one position and walks outward, O(n) on long runs
  - Mixes up the two bounds by one
follow_ups:
  - Count how many times the value appears.
  - Do it for many queries at once.
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Binary search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Binary_search
    accessed: 2026-12-31
coding:
  signature: "valueSpan(sorted_values: int[], target: int) -> int[]"
  todo: "Return [first, last] index of target, or [-1, -1]."
  examples:
    - { args: [[5, 7, 7, 8, 8, 10], 8], expected: [3, 4] }
    - { args: [[5, 7, 7, 8, 8, 10], 6], expected: [-1, -1] }
  hidden:
    - { name: "empty list", args: [[], 0], expected: [-1, -1] }
    - { name: "one match", args: [[1], 1], expected: [0, 0] }
    - { name: "all match", args: [[2, 2, 2, 2], 2], expected: [0, 3] }
    - { name: "at the start", args: [[1, 1, 2], 1], expected: [0, 1] }
    - { name: "at the end", args: [[1, 2, 2], 2], expected: [1, 2] }
    - { name: "beyond the end", args: [[1, 2, 3], 9], expected: [-1, -1] }
    - { name: "long run", args: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2], 1], expected: [100, 599] }
  constraints:
    - "0 ≤ len(sorted_values) ≤ 10⁵"
    - "sorted_values is non-decreasing"
  hints:
    - "One search can find the first index with value ≥ target. What would a second search look for?"
    - "first = lower_bound(target); last = lower_bound(target + 1) - 1. Check first is in range and holds the target."
    - "def lower(t): lo, hi = 0, n; while lo < hi: mid = (lo + hi) // 2; if a[mid] < t: lo = mid + 1 else: hi = mid; return lo; i = lower(target); if i == n or a[i] != target: return [-1, -1]; return [i, lower(target + 1) - 1]"
  complexity: { time: "O(log n)", space: "O(1)" }
---
Order ids are sorted with repeats. Return the first and last index of a target id as [first, last], or [-1, -1] if it is missing. Use O(log n) time.

```
sorted_values = [5, 7, 7, 8, 8, 10]
target        = 8
->  [3, 4]

sorted_values = [5, 7, 7, 8, 8, 10]
target        = 6
->  [-1, -1]
```
