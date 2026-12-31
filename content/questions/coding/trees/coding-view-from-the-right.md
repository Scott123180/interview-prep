---
id: coding-view-from-the-right
title: What you see from the right side of a tree
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [binary-tree, bfs]
why_asked: Level-order traversal with a twist; candidates who think "rightmost per level" solve it in minutes, others chase right children.
signals:
  - Takes the last node of each level in a BFS
  - Or does a DFS visiting right first and records the first node per depth
  - Handles left nodes that are visible because the right side is short
  - O(n)
pitfalls:
  - Follows only right children and misses visible left nodes
  - Takes the first node of each level
follow_ups:
  - Return the left view.
  - Return the view from the top.
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Breadth-first search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Breadth-first_search
    accessed: 2026-12-31
coding:
  signature: "rightView(root: TreeNode) -> int[]"
  todo: "Return the value of the rightmost node of each level, top to bottom."
  examples:
    - { args: [[1, 2, 3, null, 5, null, 4]], expected: [1, 3, 4] }
    - { args: [[1, 2, 3, 4]], expected: [1, 3, 4] }
  hidden:
    - { name: "empty", args: [[]], expected: [] }
    - { name: "one node", args: [[1]], expected: [1] }
    - { name: "left chain", args: [[1, 2, null, 3]], expected: [1, 2, 3] }
    - { name: "right chain", args: [[1, null, 2, null, 3]], expected: [1, 2, 3] }
    - { args: [[1, 2, 3, null, 5, 6]], expected: [1, 3, 6] }
    - { name: "bigger tree", args: [[5, -13, 26, -29, 33, 12, -35, 29, 22, -5, 37, -13, -18, null, null, -45, -19, 37, null, -1, 50, -28, 50, null, 27, -12, -30, 27, -37, -50, null, 17, -24, null, null, null, null, 33, 43, -3, null, null, null, 1, 11, -30, -44, null, null, null, -29, -6, -44, 46, null, null, null, 7, -13, -23, 23, 11, null, null, null, 33, -9, null, null, null, null, null, 1, null, null, null, null, null, null, -32, 36, 23, -47, null, -50, null, null, -19, 9, null, null, -22, -21, 3, -30, 34, null, -49, null, 22, 49, null, null, -35, null, -29, null, null, null, null, null, null, null, -43, 1, null, -16, -42, null, null, null, null, null, 34, -16, null, 17, -24, null, null, null, null, -41, null, null, null, null, null, null, null, 34, null, null, null, null, null, null, null, 35]], expected: [5, 26, -35, -18, -30, -44, -9, -21, -29, -24, 34, 35] }
  constraints:
    - "0 ≤ nodes ≤ 10⁴"
  hints:
    - "Each level contributes exactly one visible node. Which one?"
    - "Do a level-by-level traversal and keep the last value of each level."
    - "out = []; level = [root] if root else []; while level: out.append(level[-1].val); level = [c for n in level for c in (n.left, n.right) if c]; return out"
  complexity: { time: "O(n)", space: "O(n)" }
---
Standing to the right of a binary tree, you see one node per level: the rightmost one. Return their values from top to bottom.

```
root = [1, 2, 3, null, 5, null, 4]
->  [1, 3, 4]

root = [1, 2, 3, 4]
->  [1, 3, 4]
```

Tests write a tree in level order, with null for a missing child.
