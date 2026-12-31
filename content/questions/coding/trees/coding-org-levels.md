---
id: coding-org-levels
title: Org chart level by level
category: coding
subcategory: trees
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [binary-tree, bfs]
why_asked: Breadth-first search with level boundaries, the base of many tree and graph problems.
signals:
  - Uses a queue and processes one level at a time by its size
  - Returns values grouped by level, left to right
  - O(n) time and space
  - Handles an empty tree
pitfalls:
  - Uses a stack and gets a depth-first order
  - Mixes levels because the level size is not fixed before the loop
follow_ups:
  - Return the levels in zigzag order.
  - Return only the last level.
references:
  - title: Get that job at Google
    author: Steve Yegge
    year: 2008
    url: https://steve-yegge.blogspot.com/2008/03/get-that-job-at-google.html
    accessed: 2026-12-31
  - title: Breadth-first search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Breadth-first_search
    accessed: 2026-12-31
coding:
  signature: "treeLevels(root: TreeNode) -> int[][]"
  todo: "Return the values of each level, top to bottom, left to right."
  examples:
    - { args: [[3, 9, 20, null, null, 15, 7]], expected: [[3], [9, 20], [15, 7]] }
    - { args: [[1]], expected: [[1]] }
  hidden:
    - { name: "empty", args: [[]], expected: [] }
    - { name: "left chain", args: [[1, 2, null, 3]], expected: [[1], [2], [3]] }
    - { name: "full tree", args: [[1, 2, 3, 4, 5, 6, 7]], expected: [[1], [2, 3], [4, 5, 6, 7]] }
    - { name: "negative values", args: [[-1, -2, -3]], expected: [[-1], [-2, -3]] }
    - { name: "bigger tree", args: [[5, -13, 26, -29, 33, 12, -35, 29, 22, -5, 37, -13, -18, null, null, -45, -19, 37, null, -1, 50, -28, 50, null, 27, -12, -30, 27, -37, -50, null, 17, -24, null, null, null, null, 33, 43, -3, null, null, null, 1, 11, -30, -44, null, null, null, -29, -6, -44, 46, null, null, null, 7, -13, -23, 23, 11, null, null, null, 33, -9, null, null, null, null, null, 1, null, null, null, null, null, null, -32, 36, 23, -47, null, -50, null, null, -19, 9, null, null, -22, -21, 3, -30, 34, null, -49, null, 22, 49, null, null, -35, null, -29, null, null, null, null, null, null, null, -43, 1, null, -16, -42, null, null, null, null, null, 34, -16, null, 17, -24, null, null, null, null, -41, null, null, null, null, null, null, null, 34, null, null, null, null, null, null, null, 35]], expected: [[5], [-13, 26], [-29, 33, 12, -35], [29, 22, -5, 37, -13, -18], [-45, -19, 37, -1, 50, -28, 50, 27, -12, -30], [27, -37, -50, 17, -24, 33, 43, -3, 1, 11, -30, -44], [-29, -6, -44, 46, 7, -13, -23, 23, 11, 33, -9], [1, -32, 36, 23, -47, -50, -19, 9, -22, -21], [3, -30, 34, -49, 22, 49, -35, -29], [-43, 1, -16, -42, 34, -16, 17, -24], [-41, 34], [35]] }
    - { args: [[1, null, 2, 3, 4]], expected: [[1], [2], [3, 4]] }
  constraints:
    - "0 ≤ nodes ≤ 2000"
  hints:
    - "Which data structure visits nodes in the order they were found, level after level?"
    - "Use a queue. At the start of each level, note how many nodes are in the queue; pop exactly that many and push their children."
    - "out = []; q = deque([root]) if root else deque(); while q: level = []; for _ in range(len(q)): n = q.popleft(); level.append(n.val); add children; out.append(level); return out"
  complexity: { time: "O(n)", space: "O(n)" }
---
Return the values of a binary tree level by level: a list per level, from the root down, each left to right.

```
root = [3, 9, 20, null, null, 15, 7]
->  [[3], [9, 20], [15, 7]]

root = [1]
->  [[1]]
```

Tests write a tree in level order, with null for a missing child.
