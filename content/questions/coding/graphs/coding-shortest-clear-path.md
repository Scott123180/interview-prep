---
id: coding-shortest-clear-path
title: Shortest clear path across a floor plan
category: coding
subcategory: graphs
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [graph, bfs, grid]
why_asked: BFS for shortest paths on an unweighted grid with eight moves; it checks start and end blocked cases.
signals:
  - Uses BFS from the top-left with eight directions
  - Counts cells on the path, as asked
  - Returns -1 when the start or end is blocked
  - O(n²)
pitfalls:
  - Uses DFS and returns a longer path
  - Moves in only four directions
  - Forgets the 1 × 1 grid
follow_ups:
  - Moves have different costs. What changes?
  - Use A* with a distance heuristic.
references:
  - title: Breadth-first search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Breadth-first_search
    accessed: 2026-12-31
  - title: Algorithms, 4th edition
    author: Robert Sedgewick and Kevin Wayne
    publisher: Addison-Wesley
    year: 2011
coding:
  signature: "clearPath(floor: int[][]) -> int"
  todo: "Return the number of cells on the shortest clear path, or -1."
  examples:
    - { args: [[[0, 1], [1, 0]]], expected: 2 }
    - { args: [[[0, 0, 0], [1, 1, 0], [1, 1, 0]]], expected: 4 }
  hidden:
    - { name: "blocked start", args: [[[1, 0], [0, 0]]], expected: -1 }
    - { name: "blocked end", args: [[[0, 0], [0, 1]]], expected: -1 }
    - { name: "one cell", args: [[[0]]], expected: 1 }
    - { name: "walled off", args: [[[0, 1, 0], [1, 1, 0], [0, 0, 0]]], expected: -1 }
    - { name: "detour", args: [[[0, 0, 0, 0], [1, 1, 1, 0], [0, 0, 0, 0], [0, 1, 1, 0]]], expected: 6 }
    - { args: [[[0, 0, 0], [0, 1, 0], [0, 0, 0]]], expected: 4 }
    - { name: "large floor", args: [[[0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0], [1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], [1, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0], [1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0], [0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0], [1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1], [1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0], [1, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0], [0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0], [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0], [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1], [0, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1]]], expected: -1 }
  constraints:
    - "1 ≤ n ≤ 100"
    - "Cells are 0 or 1"
  hints:
    - "Every move costs the same. Which search finds the fewest moves?"
    - "BFS from the top-left cell over the eight neighbors, recording the path length; stop when you reach the bottom-right."
    - "if floor[0][0] or floor[-1][-1]: return -1; queue = deque([(0, 0, 1)]); seen = {(0, 0)}; while queue: r, c, d = popleft(); if (r, c) == (n - 1, n - 1): return d; for dr in -1..1, dc in -1..1: if open and not seen: seen.add; append (nr, nc, d + 1); return -1"
  complexity: { time: "O(n²)", space: "O(n²)" }
---
A square floor plan has 0 for open cells and 1 for blocked ones. You may move to any of the eight neighbors (including diagonals). Return the number of cells on the shortest path from the top-left to the bottom-right through open cells, or -1 if there is none.

```
floor = [[0, 1], [1, 0]]
->  2

floor = [[0, 0, 0], [1, 1, 0], [1, 1, 0]]
->  4
```
