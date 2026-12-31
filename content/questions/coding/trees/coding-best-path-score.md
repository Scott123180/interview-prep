---
id: coding-best-path-score
title: Highest-scoring path in a tree
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [binary-tree, recursion, dfs]
why_asked: "A hard tree recursion with negative values: you must separate the best path through a node from the best branch you return upward."
signals:
  - Returns the best one-sided branch (clamped at 0) from each call
  - Updates the global best with node + left + right
  - Handles a tree of only negative values
  - O(n)
pitfalls:
  - Clamps the global answer at 0 and fails when all values are negative
  - Returns a path that bends upward to the parent
follow_ups:
  - Return the path itself.
  - The path must start at the root. What changes?
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Depth-first search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Depth-first_search
    accessed: 2026-12-31
coding:
  signature: "bestPathScore(root: TreeNode) -> int"
  todo: "Return the largest sum of values along any path of at least one node."
  examples:
    - { args: [[1, 2, 3]], expected: 6 }
    - { args: [[-10, 9, 20, null, null, 15, 7]], expected: 42 }
  hidden:
    - { name: "one negative node", args: [[-3]], expected: -3 }
    - { name: "all negative", args: [[-2, -1, -3]], expected: -1 }
    - { name: "a chain", args: [[1, -2, null, 3]], expected: 3 }
    - { name: "skip a bad child", args: [[5, -100, 4]], expected: 9 }
    - { args: [[2, -1, 3, 4, null, null, -5]], expected: 8 }
    - { name: "bigger tree", args: [[5, -13, 26, -29, 33, 12, -35, 29, 22, -5, 37, -13, -18, null, null, -45, -19, 37, null, -1, 50, -28, 50, null, 27, -12, -30, 27, -37, -50, null, 17, -24, null, null, null, null, 33, 43, -3, null, null, null, 1, 11, -30, -44, null, null, null, -29, -6, -44, 46, null, null, null, 7, -13, -23, 23, 11, null, null, null, 33, -9, null, null, null, null, null, 1, null, null, null, null, null, null, -32, 36, 23, -47, null, -50, null, null, -19, 9, null, null, -22, -21, 3, -30, 34, null, -49, null, 22, 49, null, null, -35, null, -29, null, null, null, null, null, null, null, -43, 1, null, -16, -42, null, null, null, null, null, 34, -16, null, 17, -24, null, null, null, null, -41, null, null, null, null, null, null, null, 34, null, null, null, null, null, null, null, 35]], expected: 267 }
  constraints:
    - "1 ≤ nodes ≤ 3 · 10⁴"
    - "-1000 ≤ val ≤ 1000"
  hints:
    - "At one node, a path can bend there and use both children, or continue up to the parent using one child. Which do you return to the parent?"
    - "Return the best single branch going down from the node (never below 0); use node + left branch + right branch to update the overall best."
    - "best = -inf; def gain(n): if not n: return 0; l = max(gain(n.left), 0); r = max(gain(n.right), 0); best = max(best, n.val + l + r); return n.val + max(l, r)"
  complexity: { time: "O(n)", space: "O(h)" }
---
A path in a tree is a sequence of nodes where each pair of neighbors is connected, using each node at most once; it need not pass through the root. Return the largest sum of values along any non-empty path. The tree is not empty.

```
root = [1, 2, 3]
->  6

root = [-10, 9, 20, null, null, 15, 7]
->  42
```

Tests write a tree in level order, with null for a missing child.
