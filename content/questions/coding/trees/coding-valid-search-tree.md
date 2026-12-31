---
id: coding-valid-search-tree
title: Is it a valid search tree?
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [bst, recursion]
why_asked: "Checks the classic misunderstanding: comparing a node only with its children is not enough; bounds must flow down."
signals:
  - Passes lower and upper bounds down the recursion
  - Or checks that an in-order walk is strictly increasing
  - Handles duplicates by the statement’s rule (not allowed)
  - O(n) time
pitfalls:
  - Compares each node with its direct children only
  - Uses the smallest int as a sentinel and fails on that value
  - Allows equal values
follow_ups:
  - Two nodes of a valid tree were swapped. Fix it.
  - Find the largest subtree that is a valid search tree.
references:
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
  - title: Binary search tree
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Binary_search_tree
    accessed: 2026-12-31
coding:
  signature: "validSearchTree(root: TreeNode) -> bool"
  todo: "Return true if every left subtree is smaller and every right subtree larger."
  examples:
    - { args: [[2, 1, 3]], expected: true }
    - { args: [[5, 1, 4, null, null, 3, 6]], expected: false }
  hidden:
    - { name: "empty", args: [[]], expected: true }
    - { name: "one node", args: [[0]], expected: true }
    - { name: "deep violation", args: [[5, 4, 6, null, null, 3, 7]], expected: false }
    - { name: "duplicate value", args: [[2, 2]], expected: false }
    - { name: "extreme values", args: [[-2147483647, null, 2147483647]], expected: true }
    - { name: "big valid tree", args: [[2974, 178, 3401, 151, 1114, 3152, 4700, 18, null, 933, 2712, 3032, 3198, 4331, 4908, 13, 123, 487, 1009, 1992, 2863, 3004, 3033, 3153, 3318, 3935, 4683, 4720, 4911, 7, null, 75, 148, 426, 876, 938, 1086, 1463, 2537, 2853, 2889, 3002, 3030, null, 3068, null, null, 3204, 3325, 3701, 4133, 4591, 4699, null, 4786, null, 4915, null, null, 54, 112, null, null, 290, 478, 758, 888, null, null, 1019, 1094, 1313, 1971, 2167, 2591, 2756, null, null, 2955, null, null, null, null, null, null, null, 3313, null, 3354, 3545, 3734, 4016, 4315, 4542, 4620, null, null, 4751, 4860, null, null, null, null, null, null, 235, 358, 462, null, 621, 815, null, 926, null, 1040, null, null, 1223, 1378, 1757, null, 2065, 2359, 2550, 2624, 2719, 2785, 2947, 2964, 3288, null, null, null, 3491, 3671, null, 3883, 3960, 4084, 4263, null, 4405, 4567, 4603, 4660, 4743, 4760, 4826, null, null, 250, 352, 396, null, null, 613, 732, null, null, 890, null, null, 1041, 1202, 1273, 1351, null, 1604, 1920, 2028, 2081, 2213, null, null, 2551, 2620, 2625, null, null, null, null, null, null, null, null, 3268, null, 3425, 3534, 3561, null, 3801, 3903, null, null, 4080, 4127, 4223, 4313, null, null, 4552, null, null, null, null, null, null, null, null, null, null, null, null, null, 341, 353, 379, null, 560, null, 725, null, null, 895, null, null, 1153, 1218, null, 1286, 1315, 1366, 1568, 1615, 1913, null, 2015, 2029, null, 2135, 2177, 2318, null, 2570, null, null, null, 2699, null, null, 3423, null, 3509, null, null, 3658, 3755, 3879, null, 3914, null, null, 4089, null, 4205, 4242, 4294, null, null, null, null, null, null, null, null, 382, 525, 561, 713, null, null, null, 1133, 1156, null, null, null, null, null, null, null, 1368, 1508, 1584, null, 1684, 1847, null, 2006, null, null, null, null, 2155, null, null, 2245, null, null, null, 2691, null, null, null, null, 3517, null, null, null, 3780, 3855, null, null, 3929, null, null, 4144, null, 4224, 4252, null, null, null, null, null, 530, null, null, null, null, null, null, 1154, null, null, null, 1478, 1565, null, null, null, 1718, 1811, 1888, null, null, null, null, null, 2311, null, null, null, null, null, null, 3838, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 1689, null, null, null, 1878, null, 2308]], expected: true }
    - { args: [[10, 5, 15, null, null, 6, 20]], expected: false }
  constraints:
    - "0 ≤ nodes ≤ 10⁴"
    - "Values fit in a 32-bit integer"
  hints:
    - "A node deep in the left subtree of the root must be smaller than the root. Does checking only its parent ensure that?"
    - "Pass down the open range (low, high) each node must fall in: going left narrows high, going right narrows low."
    - "def ok(n, lo, hi): if not n: return True; if not lo < n.val < hi: return False; return ok(n.left, lo, n.val) and ok(n.right, n.val, hi); return ok(root, -inf, inf)"
  complexity: { time: "O(n)", space: "O(h)" }
---
A binary search tree has, at every node, all values in the left subtree strictly smaller and all values in the right subtree strictly larger than the node. Return whether a tree is one.

```
root = [2, 1, 3]
->  true

root = [5, 1, 4, null, null, 3, 6]
->  false
```

Tests write a tree in level order, with null for a missing child.
