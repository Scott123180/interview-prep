---
id: coding-widest-reservoir
title: Two walls that hold the most water
category: coding
subcategory: two-pointers
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [two-pointers, greedy]
why_asked: The answer is simple once you can argue why moving the shorter wall is safe; interviewers care about that argument.
signals:
  - Starts at both ends and always moves the shorter wall inward
  - Explains why the shorter wall cannot do better with any closer partner
  - O(n) time, O(1) space
  - Computes area as width × the shorter height
pitfalls:
  - Tries every pair, O(n²)
  - Moves the taller wall, which can skip the best pair
  - Uses the taller wall’s height for the area
follow_ups:
  - Water can now sit on top of every wall (trapping rain). How does the problem change?
  - Return the pair of indexes, not just the amount.
references:
  - title: Data Structures and Algorithms Introduction
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/code
    accessed: 2026-12-31
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
coding:
  signature: "mostWater(heights: int[]) -> int"
  todo: "Return the largest area width × min(height) over any two walls."
  examples:
    - { args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expected: 49 }
    - { args: [[1, 1]], expected: 1 }
  hidden:
    - { name: "two walls, one tall", args: [[1, 9]], expected: 1 }
    - { name: "flat walls", args: [[3, 3, 3, 3]], expected: 9 }
    - { name: "zero heights", args: [[0, 0, 5]], expected: 0 }
    - { name: "rising", args: [[1, 2, 3, 4, 5]], expected: 6 }
    - { name: "falling", args: [[5, 4, 3, 2, 1]], expected: 6 }
    - { args: [[2, 3, 10, 5, 7, 8, 9]], expected: 36 }
    - { name: "long list", args: [[82, 7694, 4079, 3566, 8260, 2682, 5299, 8256, 4646, 1006, 6363, 7188, 4172, 9005, 7081, 9401, 8655, 8170, 5245, 7991, 2805, 2849, 3149, 4591, 8295, 3993, 1410, 6033, 1940, 2333, 3912, 4804, 1903, 788, 8165, 7010, 7468, 6132, 1521, 8622, 838, 5796, 8500, 4091, 6752, 4893, 6779, 7538, 3370, 1631, 43, 1656, 6604, 7653, 6782, 8917, 2178, 7691, 2780, 9238, 344, 8020, 2276, 1782, 5120, 7450, 5170, 145, 9886, 895, 8229, 690, 374, 2908, 861, 5350, 6953, 4419, 5935, 9570, 4645, 1443, 2213, 3741, 4437, 767, 4012, 4410, 1409, 2819, 5473, 4605, 7815, 9709, 4774, 4832, 3487, 1977, 7297, 9248, 3734, 7256, 2325, 2670, 361, 2847, 9477, 6010, 9136, 2602, 2981, 2401, 9869, 5380, 4773, 4414, 5093, 9052, 8186, 9589, 6945, 5621, 2506, 6463, 4044, 4921, 3626, 3931, 9535, 9628, 1750, 312, 5636, 1075, 3670, 5608, 9990, 9493, 4237, 7194, 7721, 6485, 6693, 8052, 1701, 6110, 4956, 541, 4334, 5487, 7398, 2514, 7676, 490, 246, 3718, 9685, 2721, 374, 107, 9395, 6843, 9831, 8400, 5616, 1381, 9793, 3059, 1148, 8509, 9931, 8240, 8599, 6211, 158, 5045, 6208, 8309, 8866, 7527, 1629, 9435, 1974, 4585, 2901, 4732, 4018, 6453, 1700, 9105, 5280, 8982, 7733, 614, 9128, 9218, 1789, 8601, 4870, 4262, 6943, 652, 7616, 4363, 508, 32, 6279, 5378, 3374, 2064, 2200, 2447, 7524, 770, 2498, 2701, 5791, 8250, 971, 6845, 2648, 971, 9566, 6183, 2328, 2278, 8761, 7569, 6336, 6116, 7313, 3464, 1182, 7999, 9914, 3717, 1755, 7893, 4298, 5171, 1792, 5817, 7674, 5550, 7686, 5077, 6220, 361, 7003, 4911, 3840, 6927, 9618, 7967, 9883, 5079, 2026, 6263, 5458, 2797, 4797, 2140, 9593, 5795, 8491, 3353, 6403, 7078, 6036, 607, 2464, 8783, 4224, 8249, 572, 7108, 8512, 4949, 3723, 8564, 876, 4591, 2175, 3306, 2074, 9145, 7371, 931, 1157, 1140, 8637, 9535, 6222, 1311, 7975, 834, 947, 2910, 385, 3335]], expected: 2594676 }
  constraints:
    - "2 ≤ len(heights) ≤ 10⁵"
    - "0 ≤ heights[i] ≤ 10⁴"
  hints:
    - "Start with the widest pair. Which of its two walls limits the capacity?"
    - "The shorter wall can never do better with a closer partner, so move that one inward. Keep the best capacity seen."
    - "i, j = 0, n - 1; best = 0; while i < j: best = max(best, (j - i) * min(h[i], h[j])); if h[i] < h[j]: i += 1 else: j -= 1; return best"
  complexity: { time: "O(n)", space: "O(1)" }
---
Walls of different heights stand at positions 0, 1, 2… along a line. Two walls with the ground between them form a tank whose capacity is the distance between them times the height of the shorter wall. Return the largest capacity of any two walls.

```
heights = [1, 8, 6, 2, 5, 4, 8, 3, 7]
->  49

heights = [1, 1]
->  1
```
