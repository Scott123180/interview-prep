---
id: coding-tree-diameter
title: Longest path between two nodes of a tree
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [binary-tree, recursion, dfs]
why_asked: A recursion that returns one thing (height) while computing another (the best path); a pattern many hard tree problems reuse.
signals:
  - Returns height from the recursion and updates a best diameter on the side
  - Counts the diameter in edges as stated
  - Knows the path need not pass through the root
  - O(n)
pitfalls:
  - Assumes the longest path goes through the root
  - Recomputes heights at every node, O(n²)
  - Mixes counting nodes and edges
follow_ups:
  - Return the path itself.
  - Do it for a general tree given as edges.
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Depth-first search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Depth-first_search
    accessed: 2026-12-31
coding:
  signature: "treeDiameter(root: TreeNode) -> int"
  todo: "Return the number of edges on the longest path between any two nodes."
  examples:
    - { args: [[1, 2, 3, 4, 5]], expected: 3 }
    - { args: [[1, 2]], expected: 1 }
  hidden:
    - { name: "empty", args: [[]], expected: 0 }
    - { name: "one node", args: [[1]], expected: 0 }
    - { name: "path avoids the root", args: [[1, 2, null, 3, 4, 5, null, null, 6, 7, null, null, 8]], expected: 6 }
    - { name: "chain", args: [[1, 2, null, 3, null, 4]], expected: 3 }
    - { name: "full tree", args: [[1, 2, 3, 4, 5, 6, 7]], expected: 4 }
    - { name: "bigger tree", args: [[5, -13, 26, -29, 33, 12, -35, 29, 22, -5, 37, -13, -18, null, null, -45, -19, 37, null, -1, 50, -28, 50, null, 27, -12, -30, 27, -37, -50, null, 17, -24, null, null, null, null, 33, 43, -3, null, null, null, 1, 11, -30, -44, null, null, null, -29, -6, -44, 46, null, null, null, 7, -13, -23, 23, 11, null, null, null, 33, -9, null, null, null, null, null, 1, null, null, null, null, null, null, -32, 36, 23, -47, null, -50, null, null, -19, 9, null, null, -22, -21, 3, -30, 34, null, -49, null, 22, 49, null, null, -35, null, -29, null, null, null, null, null, null, null, -43, 1, null, -16, -42, null, null, null, null, null, 34, -16, null, 17, -24, null, null, null, null, -41, null, null, null, null, null, null, null, 34, null, null, null, null, null, null, null, 35]], expected: 19 }
  constraints:
    - "0 ≤ nodes ≤ 10⁴"
  hints:
    - "The longest path bends at some node. At that node, how long can it be?"
    - "At each node the longest path bending there is height(left) + height(right). Compute heights bottom-up and keep the best sum."
    - "best = 0; def height(n): if not n: return 0; l = height(n.left); r = height(n.right); best = max(best, l + r); return 1 + max(l, r); height(root); return best"
  complexity: { time: "O(n)", space: "O(h)" }
---
Return the diameter of a binary tree: the number of edges on the longest path between any two nodes. The path does not have to pass through the root. An empty tree or a single node has diameter 0.

```
root = [1, 2, 3, 4, 5]
->  3

root = [1, 2]
->  1
```

Tests write a tree in level order, with null for a missing child.
