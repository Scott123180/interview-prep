---
id: coding-kth-smallest-in-search-tree
title: The k-th smallest value in a search tree
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [bst, inorder, stack]
why_asked: In-order traversal of a search tree yields sorted order; the iterative version that stops early shows control of the traversal.
signals:
  - Uses an in-order traversal and stops at the k-th value
  - Writes the iterative version with an explicit stack
  - O(h + k) time
  - Discusses keeping subtree sizes for repeated queries
pitfalls:
  - Collects all values and sorts them
  - Does not stop early
follow_ups:
  - The tree changes often and k-th queries are frequent. What would you store?
  - Find the k-th largest instead.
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
  signature: "kthSmallest(root: TreeNode, k: int) -> int"
  todo: "Return the k-th smallest value (1-indexed)."
  examples:
    - { args: [[3, 1, 4, null, 2], 1], expected: 1 }
    - { args: [[5, 3, 6, 2, 4, null, null, 1], 3], expected: 3 }
  hidden:
    - { name: "one node", args: [[7], 1], expected: 7 }
    - { name: "largest", args: [[3, 1, 4, null, 2], 4], expected: 4 }
    - { name: "right chain", args: [[1, null, 2, null, 3], 2], expected: 2 }
    - { name: "left chain", args: [[3, 2, null, 1], 3], expected: 3 }
    - { name: "big tree", args: [[2974, 178, 3401, 151, 1114, 3152, 4700, 18, null, 933, 2712, 3032, 3198, 4331, 4908, 13, 123, 487, 1009, 1992, 2863, 3004, 3033, 3153, 3318, 3935, 4683, 4720, 4911, 7, null, 75, 148, 426, 876, 938, 1086, 1463, 2537, 2853, 2889, 3002, 3030, null, 3068, null, null, 3204, 3325, 3701, 4133, 4591, 4699, null, 4786, null, 4915, null, null, 54, 112, null, null, 290, 478, 758, 888, null, null, 1019, 1094, 1313, 1971, 2167, 2591, 2756, null, null, 2955, null, null, null, null, null, null, null, 3313, null, 3354, 3545, 3734, 4016, 4315, 4542, 4620, null, null, 4751, 4860, null, null, null, null, null, null, 235, 358, 462, null, 621, 815, null, 926, null, 1040, null, null, 1223, 1378, 1757, null, 2065, 2359, 2550, 2624, 2719, 2785, 2947, 2964, 3288, null, null, null, 3491, 3671, null, 3883, 3960, 4084, 4263, null, 4405, 4567, 4603, 4660, 4743, 4760, 4826, null, null, 250, 352, 396, null, null, 613, 732, null, null, 890, null, null, 1041, 1202, 1273, 1351, null, 1604, 1920, 2028, 2081, 2213, null, null, 2551, 2620, 2625, null, null, null, null, null, null, null, null, 3268, null, 3425, 3534, 3561, null, 3801, 3903, null, null, 4080, 4127, 4223, 4313, null, null, 4552, null, null, null, null, null, null, null, null, null, null, null, null, null, 341, 353, 379, null, 560, null, 725, null, null, 895, null, null, 1153, 1218, null, 1286, 1315, 1366, 1568, 1615, 1913, null, 2015, 2029, null, 2135, 2177, 2318, null, 2570, null, null, null, 2699, null, null, 3423, null, 3509, null, null, 3658, 3755, 3879, null, 3914, null, null, 4089, null, 4205, 4242, 4294, null, null, null, null, null, null, null, null, 382, 525, 561, 713, null, null, null, 1133, 1156, null, null, null, null, null, null, null, 1368, 1508, 1584, null, 1684, 1847, null, 2006, null, null, null, null, 2155, null, null, 2245, null, null, null, 2691, null, null, null, null, 3517, null, null, null, 3780, 3855, null, null, 3929, null, null, 4144, null, 4224, 4252, null, null, null, null, null, 530, null, null, null, null, null, null, 1154, null, null, null, 1478, 1565, null, null, null, 1718, 1811, 1888, null, null, null, null, null, 2311, null, null, null, null, null, null, 3838, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 1689, null, null, null, 1878, null, 2308], 100], expected: 2359 }
    - { name: "big tree first", args: [[2974, 178, 3401, 151, 1114, 3152, 4700, 18, null, 933, 2712, 3032, 3198, 4331, 4908, 13, 123, 487, 1009, 1992, 2863, 3004, 3033, 3153, 3318, 3935, 4683, 4720, 4911, 7, null, 75, 148, 426, 876, 938, 1086, 1463, 2537, 2853, 2889, 3002, 3030, null, 3068, null, null, 3204, 3325, 3701, 4133, 4591, 4699, null, 4786, null, 4915, null, null, 54, 112, null, null, 290, 478, 758, 888, null, null, 1019, 1094, 1313, 1971, 2167, 2591, 2756, null, null, 2955, null, null, null, null, null, null, null, 3313, null, 3354, 3545, 3734, 4016, 4315, 4542, 4620, null, null, 4751, 4860, null, null, null, null, null, null, 235, 358, 462, null, 621, 815, null, 926, null, 1040, null, null, 1223, 1378, 1757, null, 2065, 2359, 2550, 2624, 2719, 2785, 2947, 2964, 3288, null, null, null, 3491, 3671, null, 3883, 3960, 4084, 4263, null, 4405, 4567, 4603, 4660, 4743, 4760, 4826, null, null, 250, 352, 396, null, null, 613, 732, null, null, 890, null, null, 1041, 1202, 1273, 1351, null, 1604, 1920, 2028, 2081, 2213, null, null, 2551, 2620, 2625, null, null, null, null, null, null, null, null, 3268, null, 3425, 3534, 3561, null, 3801, 3903, null, null, 4080, 4127, 4223, 4313, null, null, 4552, null, null, null, null, null, null, null, null, null, null, null, null, null, 341, 353, 379, null, 560, null, 725, null, null, 895, null, null, 1153, 1218, null, 1286, 1315, 1366, 1568, 1615, 1913, null, 2015, 2029, null, 2135, 2177, 2318, null, 2570, null, null, null, 2699, null, null, 3423, null, 3509, null, null, 3658, 3755, 3879, null, 3914, null, null, 4089, null, 4205, 4242, 4294, null, null, null, null, null, null, null, null, 382, 525, 561, 713, null, null, null, 1133, 1156, null, null, null, null, null, null, null, 1368, 1508, 1584, null, 1684, 1847, null, 2006, null, null, null, null, 2155, null, null, 2245, null, null, null, 2691, null, null, null, null, 3517, null, null, null, 3780, 3855, null, null, 3929, null, null, 4144, null, 4224, 4252, null, null, null, null, null, 530, null, null, null, null, null, null, 1154, null, null, null, 1478, 1565, null, null, null, 1718, 1811, 1888, null, null, null, null, null, 2311, null, null, null, null, null, null, 3838, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 1689, null, null, null, 1878, null, 2308], 1], expected: 7 }
  constraints:
    - "1 ≤ k ≤ nodes ≤ 10⁴"
  hints:
    - "Which traversal of a search tree visits values in increasing order?"
    - "Walk the tree in order (left, node, right) and count; the k-th node visited is the answer. Stop as soon as you reach it."
    - "stack = []; node = root; while True: while node: stack.append(node); node = node.left; node = stack.pop(); k -= 1; if k == 0: return node.val; node = node.right"
  complexity: { time: "O(h + k)", space: "O(h)" }
---
Given a binary search tree and k, return the k-th smallest value in it (k = 1 is the smallest). k is at most the number of nodes.

```
root = [3, 1, 4, null, 2]
k    = 1
->  1

root = [5, 3, 6, 2, 4, null, null, 1]
k    = 3
->  3
```

Tests write a tree in level order, with null for a missing child.
