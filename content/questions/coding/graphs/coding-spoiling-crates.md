---
id: coding-spoiling-crates
title: Minutes until every crate spoils
category: coding
subcategory: graphs
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [graph, bfs, multi-source-bfs, grid]
why_asked: "Multi-source BFS: starting from every spoiled crate at once gives the answer in one pass, which candidates often miss."
signals:
  - Puts every spoiled crate in the queue at time 0
  - Processes the queue level by level to count minutes
  - Returns -1 when fresh crates remain unreachable
  - O(rows · cols)
pitfalls:
  - Runs a separate BFS from each spoiled crate
  - Counts one extra minute after the last spread
  - Returns 0 instead of -1 when a fresh crate is cut off
follow_ups:
  - Some cells are walls that block spoiling. Already handled?
  - Return the minute each crate spoiled.
references:
  - title: Breadth-first search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Breadth-first_search
    accessed: 2026-12-31
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "minutesToSpoil(warehouse: int[][]) -> int"
  todo: "Return the minutes until no fresh crate is left, or -1."
  examples:
    - { args: [[[2, 1, 1], [1, 1, 0], [0, 1, 1]]], expected: 4 }
    - { args: [[[2, 1, 1], [0, 1, 1], [1, 0, 1]]], expected: -1 }
  hidden:
    - { name: "nothing fresh", args: [[[0, 2]]], expected: 0 }
    - { name: "empty warehouse", args: [[[0, 0]]], expected: 0 }
    - { name: "fresh but no spoiled", args: [[[1]]], expected: -1 }
    - { name: "two sources", args: [[[2, 1, 1, 1, 2]]], expected: 2 }
    - { name: "one minute", args: [[[1, 2, 1]]], expected: 1 }
    - { args: [[[2, 2], [1, 1], [0, 0], [2, 1]]], expected: 1 }
    - { name: "large warehouse", args: [[[1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0, 1], [1, 2, 2, 1, 2, 2, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1], [1, 1, 0, 0, 2, 2, 0, 2, 1, 2, 1, 2, 1, 1, 0, 1, 1, 1, 1, 0], [1, 1, 0, 1, 0, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1], [0, 2, 1, 1, 2, 1, 1, 1, 1, 1, 1, 2, 1, 0, 2, 1, 1, 2, 2, 1], [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1], [2, 2, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 0, 2, 1, 1], [1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1], [2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 2], [1, 2, 1, 1, 1, 1, 1, 2, 1, 1, 2, 0, 1, 1, 0, 1, 1, 1, 1, 1], [0, 0, 1, 1, 1, 1, 2, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 2, 1], [1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 1, 0, 2, 1, 1, 2, 1, 1, 2], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 2, 1, 0, 1, 1, 1], [0, 1, 1, 1, 1, 2, 2, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], [0, 2, 0, 1, 1, 1, 1, 2, 1, 1, 1, 1, 0, 1, 2, 1, 1, 1, 0, 1], [1, 2, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 0, 1, 1, 1, 2, 1, 1, 2], [1, 1, 1, 2, 1, 1, 2, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], [1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 0, 1, 1, 0, 1], [0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 2, 1, 1]]], expected: -1 }
  constraints:
    - "1 ≤ rows, cols ≤ 300"
    - "Cells are 0, 1 or 2"
  hints:
    - "All spoiled crates spread at the same time. How can one search start from all of them together?"
    - "Queue every spoiled crate first, then run BFS one minute (one level) at a time, spoiling fresh neighbors. Count fresh crates to know when you are done."
    - "queue = all 2s; fresh = count of 1s; minutes = 0; while queue and fresh: for _ in range(len(queue)): pop; for neighbors that are 1: set to 2; fresh -= 1; push; minutes += 1; return minutes if fresh == 0 else -1"
  complexity: { time: "O(rows · cols)", space: "O(rows · cols)" }
---
A warehouse grid has 0 for an empty spot, 1 for a fresh crate and 2 for a spoiled crate. Each minute, every fresh crate next to a spoiled one (up, down, left, right) spoils. Return the minutes until no fresh crate is left, or -1 if that never happens.

```
warehouse = [[2, 1, 1], [1, 1, 0], [0, 1, 1]]
->  4

warehouse = [[2, 1, 1], [0, 1, 1], [1, 0, 1]]
->  -1
```
