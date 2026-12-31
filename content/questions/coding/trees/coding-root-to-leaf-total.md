---
id: coding-root-to-leaf-total
title: A root-to-leaf path with a given total
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff]
difficulty: easy
tags: [binary-tree, dfs]
why_asked: A short DFS that carries state down the tree; the leaf rule (a path must end at a leaf) is the usual slip.
signals:
  - Subtracts each value from the remaining total on the way down
  - Checks the total only at leaves
  - Returns false for an empty tree
  - O(n)
pitfalls:
  - Accepts a path that stops at an inner node
  - Returns true for an empty tree and target 0
follow_ups:
  - Return every such path.
  - Count paths that sum to the target and start anywhere.
references:
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
  - title: Depth-first search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Depth-first_search
    accessed: 2026-12-31
coding:
  signature: "hasPathTotal(root: TreeNode, target: int) -> bool"
  todo: "Return true if some root-to-leaf path adds up to target."
  examples:
    - { args: [[5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1], 22], expected: true }
    - { args: [[1, 2, 3], 5], expected: false }
  hidden:
    - { name: "empty tree", args: [[], 0], expected: false }
    - { name: "root is a leaf", args: [[7], 7], expected: true }
    - { name: "inner node does not count", args: [[1, 2], 1], expected: false }
    - { name: "negative costs", args: [[-2, null, -3], -5], expected: true }
    - { args: [[1, 2, 3], 4], expected: true }
    - { name: "bigger tree", args: [[-42, 27, 9, 50, null, -26, -22, -35, -27, -1, 39, 14, 42, null, null, null, null, null, null, null, null, -16, 1, 37, 41, 8, 24, -50, 21, null, null, -30, null, -47, null, -21, -31, 0, 7, -33, -32, 26, 23, 43, null, null, null, null, null, -49, null, 45, 28, null, null, -49, null, 40, null, -1, null, null, null, 16, null, 50, null, null, -48, null, null, null, null, null, 17, null, null, -41, 14, 21, null, null, null, -31, -35, null, -13, null, null, null, -12, null, 1, -25], 12], expected: false }
    - { name: "bigger tree, other target", args: [[-42, 27, 9, 50, null, -26, -22, -35, -27, -1, 39, 14, 42, null, null, null, null, null, null, null, null, -16, 1, 37, 41, 8, 24, -50, 21, null, null, -30, null, -47, null, -21, -31, 0, 7, -33, -32, 26, 23, 43, null, null, null, null, null, -49, null, 45, 28, null, null, -49, null, 40, null, -1, null, null, null, 16, null, 50, null, null, -48, null, null, null, null, null, 17, null, null, -41, 14, 21, null, null, null, -31, -35, null, -13, null, null, null, -12, null, 1, -25], -7], expected: false }
  constraints:
    - "0 ≤ nodes ≤ 5000"
    - "-1000 ≤ val, target ≤ 1000 (target up to ±10⁶)"
  hints:
    - "As you go down, what is left of the target after paying for the nodes so far?"
    - "Recurse with target - node.val. At a leaf, the path works if what is left is 0."
    - "def has(n, t): if not n: return False; t -= n.val; if not n.left and not n.right: return t == 0; return has(n.left, t) or has(n.right, t)"
  complexity: { time: "O(n)", space: "O(h)" }
---
A decision tree assigns a cost to every node. Return whether some path from the root down to a leaf (a node with no children) has costs adding up to the target.

```
root   = [5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1]
target = 22
->  true

root   = [1, 2, 3]
target = 5
->  false
```

Tests write a tree in level order, with null for a missing child.
