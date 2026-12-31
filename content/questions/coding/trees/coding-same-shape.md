---
id: coding-same-shape
title: Are two trees identical?
category: coding
subcategory: trees
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [binary-tree, recursion]
why_asked: "A first recursive comparison: base cases for missing nodes matter more than the recursion itself."
signals:
  - Handles both missing, one missing, and different values as base cases
  - Recurses on left and right subtrees
  - O(n) time, O(h) space
  - Mentions an iterative version with a queue of pairs
pitfalls:
  - Compares only values in traversal order, which ignores shape
  - Dereferences a missing node
follow_ups:
  - Is one tree a subtree of the other?
  - Are two trees mirror images?
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Tree traversal
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Tree_traversal
    accessed: 2026-12-31
coding:
  signature: "identicalTrees(a: TreeNode, b: TreeNode) -> bool"
  todo: "Return true if both trees have the same shape and values."
  examples:
    - { args: [[1, 2, 3], [1, 2, 3]], expected: true }
    - { args: [[1, 2], [1, null, 2]], expected: false }
  hidden:
    - { name: "both empty", args: [[], []], expected: true }
    - { name: "one empty", args: [[1], []], expected: false }
    - { name: "different values", args: [[1, 2, 3], [1, 2, 4]], expected: false }
    - { name: "same values, other shape", args: [[1, 2, null, 3], [1, 2, 3]], expected: false }
    - { name: "bigger trees", args: [[5, -13, 26, -29, 33, 12, -35, 29, 22, -5, 37, -13, -18, null, null, -45, -19, 37, null, -1, 50, -28, 50, null, 27, -12, -30, 27, -37, -50, null, 17, -24, null, null, null, null, 33, 43, -3, null, null, null, 1, 11, -30, -44, null, null, null, -29, -6, -44, 46, null, null, null, 7, -13, -23, 23, 11, null, null, null, 33, -9, null, null, null, null, null, 1, null, null, null, null, null, null, -32, 36, 23, -47, null, -50, null, null, -19, 9, null, null, -22, -21, 3, -30, 34, null, -49, null, 22, 49, null, null, -35, null, -29, null, null, null, null, null, null, null, -43, 1, null, -16, -42, null, null, null, null, null, 34, -16, null, 17, -24, null, null, null, null, -41, null, null, null, null, null, null, null, 34, null, null, null, null, null, null, null, 35], [5, -13, 26, -29, 33, 12, -35, 29, 22, -5, 37, -13, -18, null, null, -45, -19, 37, null, -1, 50, -28, 50, null, 27, -12, -30, 27, -37, -50, null, 17, -24, null, null, null, null, 33, 43, -3, null, null, null, 1, 11, -30, -44, null, null, null, -29, -6, -44, 46, null, null, null, 7, -13, -23, 23, 11, null, null, null, 33, -9, null, null, null, null, null, 1, null, null, null, null, null, null, -32, 36, 23, -47, null, -50, null, null, -19, 9, null, null, -22, -21, 3, -30, 34, null, -49, null, 22, 49, null, null, -35, null, -29, null, null, null, null, null, null, null, -43, 1, null, -16, -42, null, null, null, null, null, 34, -16, null, 17, -24, null, null, null, null, -41, null, null, null, null, null, null, null, 34, null, null, null, null, null, null, null, 35]], expected: true }
    - { args: [[5, 4, 6, null, 1], [5, 4, 6, null, 1]], expected: true }
  constraints:
    - "0 ≤ nodes ≤ 10⁴"
  hints:
    - "When are two empty trees equal? An empty and a non-empty one?"
    - "Two trees are equal when their roots match and their left subtrees are equal and their right subtrees are equal."
    - "def same(a, b): if not a and not b: return True; if not a or not b or a.val != b.val: return False; return same(a.left, b.left) and same(a.right, b.right)"
  complexity: { time: "O(n)", space: "O(h)" }
---
Two configuration trees are identical when they have the same shape and the same value at every node. Return whether they are.

```
a = [1, 2, 3]
b = [1, 2, 3]
->  true

a = [1, 2]
b = [1, null, 2]
->  false
```

Tests write a tree in level order, with null for a missing child.
