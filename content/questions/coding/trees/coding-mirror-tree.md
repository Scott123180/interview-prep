---
id: coding-mirror-tree
title: Mirror a binary tree
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff]
difficulty: easy
tags: [binary-tree, recursion]
why_asked: A short tree transformation that checks you can modify a structure recursively and return it, not just read it.
signals:
  - Swaps the children of every node, recursively or with a queue
  - Returns the same root after mirroring in place
  - States O(n) time
  - Tests the empty tree and a tree with one child
pitfalls:
  - Swaps the children and then recurses into the wrong ones twice
  - Builds a new tree when in-place was fine, or mutates when the caller needed the original
follow_ups:
  - Check whether a tree is the mirror of itself.
  - Do it iteratively.
  - What if the caller must keep the original tree?
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Tree traversal
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Tree_traversal
    accessed: 2026-12-31
coding:
  signature: "mirrorTree(root: TreeNode) -> TreeNode"
  todo: "Mirror the tree and return its root."
  examples:
    - { args: [[4, 2, 7, 1, 3, 6, 9]], expected: [4, 7, 2, 9, 6, 3, 1] }
    - { args: [[1, 2]], expected: [1, null, 2] }
  hidden:
    - { name: "empty tree", args: [[]], expected: [] }
    - { name: "one node", args: [[8]], expected: [8] }
    - { name: "only a right child", args: [[1, null, 2]], expected: [1, 2] }
    - { args: [[1, 2, 3, 4, null, null, 5]], expected: [1, 3, 2, 5, null, null, 4] }
    - { args: [[5, 3, 8, 1, 4, 7, 9, null, 2]], expected: [5, 8, 3, 9, 7, 4, 1, null, null, null, null, null, null, 2] }
    - { name: "negative values", args: [[-1, -2, -3]], expected: [-1, -3, -2] }
  constraints:
    - "0 ≤ number of nodes ≤ 10⁴"
  hints:
    - "What does mirroring do at a single node? And what must then happen below it?"
    - "Swap the two children of the root, then mirror each subtree in the same way."
    - "def mirrorTree(root): if root: root.left, root.right = mirrorTree(root.right), mirrorTree(root.left); return root"
  complexity: { time: "O(n)", space: "O(h) for a tree of height h" }
---
A layout engine stores a page as a binary tree and needs the right-to-left version of it. Mirror the tree: swap the left and right child of every node. Return the root.

```
root = [4, 2, 7, 1, 3, 6, 9]
->  [4, 7, 2, 9, 6, 3, 1]

root = [1, 2]
->  [1, null, 2]
```

Tests write a tree in level order, with null for a missing child.
