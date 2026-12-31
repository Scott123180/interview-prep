---
id: coding-fewest-hops
title: Fewest hops to the last stop
category: coding
subcategory: greedy
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [greedy, bfs, arrays]
why_asked: "The greedy as an implicit BFS by levels: each hop covers a window, and the next window ends at the farthest reach."
signals:
  - Tracks the end of the current hop and the farthest reach
  - Counts a hop when passing the current end
  - O(n) time
  - Does not count a hop after reaching the last stop
pitfalls:
  - Uses O(n²) DP
  - Counts one extra hop at the end
follow_ups:
  - Return the stops used.
  - Some stops are closed. What changes?
references:
  - title: Greedy algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Greedy_algorithm
    accessed: 2026-12-31
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
coding:
  signature: "fewestHops(jumps: int[]) -> int"
  todo: "Return the fewest moves to reach the last index (it is always reachable)."
  examples:
    - { args: [[2, 3, 1, 1, 4]], expected: 2 }
    - { args: [[2, 3, 0, 1, 4]], expected: 2 }
  hidden:
    - { name: "one stop", args: [[0]], expected: 0 }
    - { name: "one step each", args: [[1, 1, 1, 1]], expected: 3 }
    - { name: "one big jump", args: [[5, 1, 1, 1, 1, 1]], expected: 1 }
    - { args: [[1, 2, 1, 1, 1]], expected: 3 }
    - { name: "two stops", args: [[1, 0]], expected: 1 }
    - { name: "long route", args: [[3, 2, 3, 3, 1, 4, 1, 2, 4, 1, 4, 4, 2, 3, 1, 2, 4, 4, 3, 2, 3, 3, 1, 2, 2, 1, 1, 4, 2, 3, 2, 2, 2, 2, 2, 4, 4, 3, 4, 2, 1, 2, 1, 1, 3, 3, 2, 2, 3, 1, 2, 3, 1, 2, 4, 3, 2, 3, 1, 3, 4, 1, 2, 4, 1, 3, 4, 2, 3, 1, 3, 4, 1, 1, 2, 4, 3, 3, 4, 1, 3, 1, 3, 4, 3, 4, 1, 2, 4, 3, 2, 3, 4, 1, 1, 2, 2, 3, 2, 4, 3, 4, 4, 4, 3, 3, 2, 4, 4, 3, 1, 2, 2, 1, 4, 3, 1, 2, 1, 1, 4, 4, 4, 3, 4, 4, 4, 1, 4, 2, 4, 1, 4, 1, 1, 3, 1, 3, 1, 2, 3, 1, 3, 4, 4, 1, 3, 1, 2, 2, 3, 1, 4, 4, 2, 4, 2, 4, 4, 4, 1, 4, 3, 4, 1, 2, 4, 3, 2, 4, 3, 2, 3, 4, 3, 1, 1, 2, 1, 1, 3, 3, 2, 3, 3, 2, 4, 3, 2, 3, 1, 1, 2, 3, 1, 2, 2, 2, 3, 4, 3, 3, 4, 4, 2, 3, 4, 3, 3, 1, 4, 3, 3, 2, 4, 1, 1, 3, 4, 2, 2, 2, 4, 3, 2, 4, 3, 2, 3, 3, 1, 1, 2, 4, 1, 1, 3, 4, 3, 3, 3, 3, 1, 4, 4, 3, 2, 3, 4, 3, 1, 1, 1, 4, 1, 3, 3, 1, 3, 1, 3, 2, 1, 2, 4, 4, 1, 2, 1, 3, 2, 2, 2, 4, 1, 4, 4, 3, 1, 4, 2, 4, 2, 3, 4, 4, 4, 1, 4, 2, 1, 1, 3, 3, 4, 3, 1, 4, 2, 1, 3, 4, 4, 2, 4, 4, 1, 1, 1, 1, 3, 4, 1, 3, 1, 2, 2, 1, 1, 4, 3, 1, 2, 1, 3, 1, 4, 1, 2, 4, 2, 4, 2, 3, 4, 3, 4, 2, 4, 1, 1, 3, 1, 2, 3, 3, 3, 3, 2, 4, 1, 3, 2, 2, 2, 4, 3, 3, 2, 3, 3, 3, 3, 4, 1, 1, 3, 3, 2, 1, 4, 2, 2, 1, 2, 3, 3, 3, 1, 4, 4, 3, 3, 3, 3, 4, 1, 3, 1, 4, 3, 2, 1, 2, 2, 4, 4, 4, 3, 1, 2, 2, 2, 2, 2, 3, 4, 4, 1, 2, 2, 4, 4, 3, 2, 1, 2, 1, 1, 1, 2, 1, 2, 1, 2, 1, 4, 2, 4, 1, 4, 1, 3, 3, 3, 3, 3, 1, 1, 1, 3, 3, 3, 4, 4, 4, 1, 4, 3, 4, 2, 3, 3, 3, 3, 2, 4, 3, 3, 1, 2, 3, 4, 2, 3, 4, 2, 1, 3, 2, 1, 3, 4, 3, 1, 3, 4, 2, 3, 3, 1, 3, 2, 3, 2, 1, 4, 2, 2, 4, 1, 1, 2, 1, 2, 2, 3, 1, 4, 4]], expected: 178 }
  constraints:
    - "1 ≤ len(jumps) ≤ 10⁴"
    - "The last stop is reachable"
  hints:
    - "Think of the stops reachable in one move, then in two moves, and so on. What does each group look like?"
    - "Each group is a window of stops. Keep the end of the current window and the farthest reach from inside it; when you pass the end, count a move and extend."
    - "hops = end = far = 0; for i in range(len(jumps) - 1): far = max(far, i + jumps[i]); if i == end: hops += 1; end = far; return hops"
  complexity: { time: "O(n)", space: "O(1)" }
---
A rover starts at stop 0 and from stop i can move forward up to jumps[i] stops. The last stop is always reachable. Return the fewest moves to reach it.

```
jumps = [2, 3, 1, 1, 4]
->  2

jumps = [2, 3, 0, 1, 4]
->  2
```
