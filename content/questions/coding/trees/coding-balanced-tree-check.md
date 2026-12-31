---
id: coding-balanced-tree-check
title: Is a tree height-balanced?
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff]
difficulty: easy
tags: [binary-tree, recursion]
why_asked: Tests returning extra information from recursion (height, or a failure signal) to avoid an O(n²) solution.
signals:
  - Computes heights bottom-up and checks the difference at each node
  - Returns a failure marker early to keep O(n)
  - States the definition used (every node, not just the root)
  - Handles the empty tree
pitfalls:
  - Checks only the root’s two subtrees
  - Calls a separate height function at every node, O(n²)
follow_ups:
  - Make an unbalanced search tree balanced.
  - Return the deepest unbalanced node.
references:
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
  - title: Tree traversal
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Tree_traversal
    accessed: 2026-12-31
coding:
  signature: "isBalanced(root: TreeNode) -> bool"
  todo: "Return true if at every node the subtree heights differ by at most 1."
  examples:
    - { args: [[3, 9, 20, null, null, 15, 7]], expected: true }
    - { args: [[1, 2, 2, 3, 3, null, null, 4, 4]], expected: false }
  hidden:
    - { name: "empty", args: [[]], expected: true }
    - { name: "one node", args: [[1]], expected: true }
    - { name: "two-node chain", args: [[1, 2]], expected: true }
    - { name: "three-node chain", args: [[1, 2, null, 3]], expected: false }
    - { name: "unbalanced below a balanced root", args: [[1, 2, 3, 4, null, null, 5, 6, null, null, 7]], expected: false }
    - { name: "full tree", args: [[1, 2, 3, 4, 5, 6, 7]], expected: true }
  constraints:
    - "0 ≤ nodes ≤ 5000"
  hints:
    - "To decide at one node, you need both subtree heights. Can one function give you heights and detect imbalance?"
    - "Compute heights bottom-up; if any node’s subtrees differ by more than one, return a marker (like -1) all the way up."
    - "def h(n): if not n: return 0; l = h(n.left); r = h(n.right); if l < 0 or r < 0 or abs(l - r) > 1: return -1; return 1 + max(l, r); return h(root) >= 0"
  complexity: { time: "O(n)", space: "O(h)" }
---
A binary tree is height-balanced if, at every node, the heights of the left and right subtrees differ by at most one. Return whether a tree is.

```
root = [3, 9, 20, null, null, 15, 7]
->  true

root = [1, 2, 2, 3, 3, null, null, 4, 4]
->  false
```

Tests write a tree in level order, with null for a missing child.
