---
id: coding-rebuild-from-traversals
title: Rebuild a tree from two traversals
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [binary-tree, recursion, hashing]
why_asked: "Tests understanding of what traversals encode: the preorder gives the root, the inorder splits the subtrees."
signals:
  - Takes the root from preorder and splits inorder at it
  - Uses a map from value to inorder index for O(n)
  - Passes index ranges instead of slicing
  - Explains why values must be distinct
pitfalls:
  - Slices arrays at every call, O(n²)
  - Searches inorder linearly for each root
  - Mixes up left and right subtree sizes
follow_ups:
  - Rebuild from postorder and inorder.
  - Why can preorder and postorder alone be ambiguous?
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
  signature: "rebuildTree(preorder: int[], inorder: int[]) -> TreeNode"
  todo: "Return the tree with these preorder and inorder traversals."
  examples:
    - { args: [[3, 9, 20, 15, 7], [9, 3, 15, 20, 7]], expected: [3, 9, 20, null, null, 15, 7] }
    - { args: [[1], [1]], expected: [1] }
  hidden:
    - { name: "empty", args: [[], []], expected: [] }
    - { name: "left chain", args: [[3, 2, 1], [1, 2, 3]], expected: [3, 2, null, 1] }
    - { name: "right chain", args: [[1, 2, 3], [1, 2, 3]], expected: [1, null, 2, null, 3] }
    - { name: "two nodes", args: [[1, 2], [2, 1]], expected: [1, 2] }
    - { args: [[1, 2, 4, 5, 3, 6], [4, 2, 5, 1, 6, 3]], expected: [1, 2, 3, 4, 5, 6] }
    - { name: "negative values", args: [[-1, -2, -3], [-2, -1, -3]], expected: [-1, -2, -3] }
  constraints:
    - "0 ≤ nodes ≤ 3000"
    - "Values are distinct"
  hints:
    - "Which value in the preorder is the root? Where does it sit in the inorder, and what lies to its left?"
    - "The first preorder value is the root. Its position in the inorder splits the inorder into the left and right subtrees, and tells you their sizes."
    - "index = {v: i for i, v in enumerate(inorder)}; it = iter(preorder); def build(lo, hi): if lo > hi: return None; v = next(it); node = TreeNode(v); m = index[v]; node.left = build(lo, m - 1); node.right = build(m + 1, hi); return node; return build(0, n - 1)"
  complexity: { time: "O(n)", space: "O(n)" }
---
A tree with distinct values was saved as its preorder (node, left, right) and inorder (left, node, right) traversals. Rebuild it and return the root.

```
preorder = [3, 9, 20, 15, 7]
inorder  = [9, 3, 15, 20, 7]
->  [3, 9, 20, null, null, 15, 7]

preorder = [1]
inorder  = [1]
->  [1]
```

The result is checked in level order, with null for a missing child.
