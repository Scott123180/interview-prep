---
id: coding-reach-the-last-stop
title: Can the rover reach the last stop?
category: coding
subcategory: greedy
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [greedy, arrays]
why_asked: A greedy that keeps the farthest reachable index; candidates who try DP first get a chance to show they can simplify.
signals:
  - Tracks the farthest reachable index in one pass
  - Stops when the current index is beyond reach
  - O(n) time, O(1) space
  - Can explain why the greedy is correct
pitfalls:
  - Uses O(n²) DP without noticing the simpler idea
  - Off by one on the last index
follow_ups:
  - Return the fewest jumps.
  - Jumps can go backwards too.
references:
  - title: Greedy algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Greedy_algorithm
    accessed: 2026-12-31
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "canReachEnd(jumps: int[]) -> bool"
  todo: "Return true if the last index can be reached from index 0."
  examples:
    - { args: [[2, 3, 1, 1, 4]], expected: true }
    - { args: [[3, 2, 1, 0, 4]], expected: false }
  hidden:
    - { name: "one stop", args: [[0]], expected: true }
    - { name: "stuck at the start", args: [[0, 1]], expected: false }
    - { name: "exact fit", args: [[1, 1, 1, 0]], expected: true }
    - { name: "big first jump", args: [[9, 0, 0, 0, 0]], expected: true }
    - { args: [[2, 0, 0]], expected: true }
    - { name: "long route", args: [[2, 0, 0, 3, 3, 3, 2, 0, 1, 3, 3, 3, 0, 1, 2, 2, 2, 1, 3, 0, 2, 3, 1, 0, 0, 1, 2, 1, 1, 1, 2, 1, 3, 1, 1, 0, 3, 3, 2, 3, 1, 3, 1, 2, 2, 2, 0, 1, 3, 2, 2, 2, 1, 0, 3, 1, 3, 2, 0, 2, 0, 2, 1, 1, 1, 0, 0, 0, 3, 3, 3, 0, 1, 2, 2, 0, 0, 0, 2, 1, 2, 2, 1, 3, 1, 3, 3, 1, 2, 0, 0, 1, 1, 0, 1, 3, 3, 2, 2, 0, 2, 0, 3, 0, 1, 1, 1, 3, 1, 0, 3, 1, 3, 0, 3, 1, 1, 3, 0, 1, 3, 1, 3, 2, 2, 1, 2, 0, 3, 1, 1, 3, 2, 2, 0, 1, 0, 0, 0, 0, 2, 0, 1, 0, 0, 0, 1, 1, 2, 2, 1, 1, 3, 0, 0, 0, 1, 1, 1, 3, 0, 3, 2, 1, 3, 2, 0, 2, 3, 0, 0, 3, 0, 0, 3, 2, 1, 3, 2, 0, 0, 1, 0, 2, 0, 2, 0, 2, 1, 3, 2, 2, 2, 1, 1, 0, 3, 1, 2, 3, 0, 3, 3, 1, 3, 2, 1, 0, 1, 1, 1, 2, 2, 0, 2, 2, 3, 0, 2, 0, 3, 0, 3, 2, 3, 0, 3, 1, 1, 1, 3, 1, 1, 0, 3, 1, 2, 2, 2, 3, 1, 2, 2, 0, 1, 0, 2, 0, 3, 1, 0, 1, 2, 0, 3, 0, 3, 0, 2, 2, 0, 3, 3, 3, 2, 3, 2, 3, 0, 1, 3, 2, 1, 3, 1, 0, 3, 2, 1, 1, 0, 2, 3, 0, 0, 0, 3, 3, 0, 1, 1, 3, 2, 1, 0, 3, 2, 2, 0, 1, 2, 1, 2, 0, 2, 1, 2, 1, 1, 2, 0, 2, 2, 3, 2, 1, 1, 3, 0, 1, 3, 3, 3, 0, 0, 0, 0, 3, 1, 0, 2, 1, 0, 3, 0, 0, 3, 1, 0, 0, 3, 2, 1, 2, 1, 2, 1, 0, 0, 2, 1, 2, 0, 1, 3, 1, 0, 1, 1, 1, 2, 3, 0, 2, 2, 2, 3, 1, 2, 2, 0, 1, 0, 0, 1, 0, 3, 1, 0, 0, 2, 2, 0, 0, 2, 3, 2, 2, 3, 3, 0, 2, 3, 0, 1, 1, 3, 0, 1, 2, 3, 2, 2, 0, 1, 0, 2, 2, 2, 1, 3, 0, 2, 0, 3, 3, 1, 1, 1, 3, 2, 1, 3, 0, 0, 1, 0, 2, 0, 0, 1, 2, 0, 2, 2, 3, 0, 0, 2, 0, 0, 2, 2, 0, 2, 2, 0, 0, 3, 1, 2, 1, 3, 2, 3, 2, 3, 1, 2, 1, 2, 3, 1, 0, 0, 1, 2, 1, 2, 3, 2, 2, 2, 3, 3, 0, 0, 0, 1, 3, 1, 0, 1, 2, 1, 1, 2, 3, 0, 0, 2, 3, 2, 2, 1, 0, 1, 3, 3, 0]], expected: false }
    - { name: "long route with a gap", args: [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]], expected: false }
  constraints:
    - "1 ≤ len(jumps) ≤ 10⁴"
    - "0 ≤ jumps[i] ≤ 10⁵"
  hints:
    - "Instead of trying every path, what single number summarizes how far you can get so far?"
    - "Walk left to right keeping the farthest reachable stop. If you reach a stop beyond it, you are stuck."
    - "far = 0; for i, j in enumerate(jumps): if i > far: return False; far = max(far, i + j); return True"
  complexity: { time: "O(n)", space: "O(1)" }
---
A rover starts at stop 0. From stop i it can move forward up to jumps[i] stops. Return whether it can reach the last stop.

```
jumps = [2, 3, 1, 1, 4]
->  true

jumps = [3, 2, 1, 0, 4]
->  false
```
