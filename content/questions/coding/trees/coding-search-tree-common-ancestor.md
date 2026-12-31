---
id: coding-search-tree-common-ancestor
title: Lowest shared ancestor in a search tree
category: coding
subcategory: trees
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [bst, lca]
why_asked: "Using the search-tree order to skip most of the tree: the split point of the two values is the answer."
signals:
  - Walks down from the root comparing both values with the node
  - Stops where the values split or one equals the node
  - O(h) time, O(1) space
  - Contrasts it with the general binary-tree version
pitfalls:
  - Solves the general binary-tree problem and ignores the order
  - Forgets that a node can be its own ancestor
follow_ups:
  - Solve it for a binary tree without ordering.
  - Answer many queries quickly.
references:
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
  - title: Lowest common ancestor
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Lowest_common_ancestor
    accessed: 2026-12-31
coding:
  signature: "sharedAncestor(root: TreeNode, p: int, q: int) -> int"
  todo: "Return the value of the lowest node that has both p and q below it (or is one of them)."
  examples:
    - { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 2, 8], expected: 6 }
    - { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 2, 4], expected: 2 }
  hidden:
    - { name: "same value", args: [[2, 1, 3], 1, 1], expected: 1 }
    - { name: "root is one of them", args: [[2, 1, 3], 2, 3], expected: 2 }
    - { name: "deep split", args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 3, 5], expected: 4 }
    - { name: "reversed order", args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 9, 7], expected: 8 }
    - { name: "chain", args: [[1, null, 2, null, 3], 2, 3], expected: 2 }
    - { name: "big tree", args: [[2974, 178, 3401, 151, 1114, 3152, 4700, 18, null, 933, 2712, 3032, 3198, 4331, 4908, 13, 123, 487, 1009, 1992, 2863, 3004, 3033, 3153, 3318, 3935, 4683, 4720, 4911, 7, null, 75, 148, 426, 876, 938, 1086, 1463, 2537, 2853, 2889, 3002, 3030, null, 3068, null, null, 3204, 3325, 3701, 4133, 4591, 4699, null, 4786, null, 4915, null, null, 54, 112, null, null, 290, 478, 758, 888, null, null, 1019, 1094, 1313, 1971, 2167, 2591, 2756, null, null, 2955, null, null, null, null, null, null, null, 3313, null, 3354, 3545, 3734, 4016, 4315, 4542, 4620, null, null, 4751, 4860, null, null, null, null, null, null, 235, 358, 462, null, 621, 815, null, 926, null, 1040, null, null, 1223, 1378, 1757, null, 2065, 2359, 2550, 2624, 2719, 2785, 2947, 2964, 3288, null, null, null, 3491, 3671, null, 3883, 3960, 4084, 4263, null, 4405, 4567, 4603, 4660, 4743, 4760, 4826, null, null, 250, 352, 396, null, null, 613, 732, null, null, 890, null, null, 1041, 1202, 1273, 1351, null, 1604, 1920, 2028, 2081, 2213, null, null, 2551, 2620, 2625, null, null, null, null, null, null, null, null, 3268, null, 3425, 3534, 3561, null, 3801, 3903, null, null, 4080, 4127, 4223, 4313, null, null, 4552, null, null, null, null, null, null, null, null, null, null, null, null, null, 341, 353, 379, null, 560, null, 725, null, null, 895, null, null, 1153, 1218, null, 1286, 1315, 1366, 1568, 1615, 1913, null, 2015, 2029, null, 2135, 2177, 2318, null, 2570, null, null, null, 2699, null, null, 3423, null, 3509, null, null, 3658, 3755, 3879, null, 3914, null, null, 4089, null, 4205, 4242, 4294, null, null, null, null, null, null, null, null, 382, 525, 561, 713, null, null, null, 1133, 1156, null, null, null, null, null, null, null, 1368, 1508, 1584, null, 1684, 1847, null, 2006, null, null, null, null, 2155, null, null, 2245, null, null, null, 2691, null, null, null, null, 3517, null, null, null, 3780, 3855, null, null, 3929, null, null, 4144, null, 4224, 4252, null, null, null, null, null, 530, null, null, null, null, null, null, 1154, null, null, null, 1478, 1565, null, null, null, 1718, 1811, 1888, null, null, null, null, null, 2311, null, null, null, null, null, null, 3838, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 1689, null, null, null, 1878, null, 2308], 2974, 2308], expected: 2974 }
  constraints:
    - "2 ≤ nodes ≤ 10⁵"
    - "p and q are in the tree"
  hints:
    - "In a search tree, if both values are smaller than the node, where must their ancestor be?"
    - "Walk down from the root: go left if both are smaller, right if both are larger; otherwise you are at the split point."
    - "node = root; while True: if p < node.val and q < node.val: node = node.left; elif p > node.val and q > node.val: node = node.right; else: return node.val"
  complexity: { time: "O(h)", space: "O(1)" }
---
Given a binary search tree with distinct values and two values p and q that are both in the tree, return the value of their lowest common ancestor: the deepest node that has both in its subtree, where a node counts as being in its own subtree.

```
root = [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5]
p    = 2
q    = 8
->  6

root = [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5]
p    = 2
q    = 4
->  2
```

Tests write a tree in level order, with null for a missing child.
