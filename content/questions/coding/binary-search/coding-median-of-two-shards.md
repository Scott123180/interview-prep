---
id: coding-median-of-two-shards
title: Median of two sorted shards
category: coding
subcategory: binary-search
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [binary-search, partition]
why_asked: A hard binary search over a partition, not over values; it shows whether you can define the invariant and handle empty halves.
signals:
  - Binary searches the cut in the shorter list so left parts hold half the values
  - Checks left maxima ≤ right minima with infinities for empty sides
  - Handles odd and even totals and one empty list
  - O(log(min(m, n)))
pitfalls:
  - Merges both lists, O(m + n), when the log bound is asked
  - Searches the longer list and indexes out of range
  - Returns an integer median for an even total
follow_ups:
  - Find the k-th smallest value of the two lists.
  - There are many sorted shards. What then?
references:
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
coding:
  signature: "medianOfShards(a: int[], b: int[]) -> double"
  todo: "Return the median of all values of a and b."
  examples:
    - { args: [[1, 3], [2]], expected: 2.0 }
    - { args: [[1, 2], [3, 4]], expected: 2.5 }
  hidden:
    - { name: "one empty shard", args: [[], [5]], expected: 5.0 }
    - { name: "other empty shard", args: [[1, 2, 3, 4], []], expected: 2.5 }
    - { name: "all equal", args: [[2, 2], [2, 2]], expected: 2.0 }
    - { name: "disjoint ranges", args: [[1, 2, 3], [10, 20, 30, 40]], expected: 10.0 }
    - { name: "negative values", args: [[-5, -3, -1], [-2]], expected: -2.5 }
    - { args: [[1, 4, 7, 9], [2, 3, 8]], expected: 4.0 }
    - { name: "long shards", args: [[-9958, -9930, -9914, -9877, -9732, -9620, -9546, -9475, -9412, -9385, -9339, -9178, -9149, -9088, -9036, -8976, -8909, -8874, -8857, -8852, -8844, -8797, -8734, -8681, -8681, -8590, -7983, -7898, -7880, -7828, -7788, -7743, -7654, -7572, -7519, -7328, -7297, -7274, -7189, -7183, -7162, -7105, -7080, -7073, -7053, -6972, -6825, -6813, -6787, -6772, -6765, -6750, -6630, -6593, -6328, -6267, -6140, -5909, -5903, -5893, -5883, -5870, -5678, -5668, -5654, -5653, -5602, -5593, -5485, -5458, -5386, -5224, -5158, -5150, -5116, -5083, -5043, -5011, -4889, -4786, -4691, -4576, -4542, -4526, -4510, -4438, -4377, -4356, -4188, -4176, -4135, -3993, -3970, -3937, -3924, -3835, -3791, -3747, -3734, -3670, -3647, -3638, -3608, -3444, -3402, -3306, -3288, -3201, -3187, -3159, -3114, -3090, -3018, -3012, -2994, -2951, -2948, -2902, -2889, -2872, -2870, -2598, -2485, -2314, -2183, -2125, -2107, -2020, -1972, -1815, -1775, -1759, -1741, -1678, -1671, -1603, -1528, -1456, -1302, -1287, -1214, -1164, -1111, -1037, -1032, -932, -883, -803, -679, -659, -641, -505, -311, -291, -270, -259, -246, -212, -99, -64, -4, 61, 304, 396, 510, 638, 719, 751, 798, 815, 871, 887, 923, 954, 1255, 1268, 1398, 1437, 1671, 1674, 1710, 1793, 1835, 1871, 1986, 2132, 2214, 2330, 2459, 2524, 2532, 2792, 2812, 2871, 2920, 3014, 3136, 3140, 3148, 3160, 3176, 3241, 3297, 3339, 3452, 3496, 3517, 3548, 3579, 3630, 3655, 3707, 3774, 3818, 3944, 3958, 4060, 4062, 4100, 4146, 4165, 4253, 4377, 4398, 4447, 4513, 4574, 4643, 4729, 4785, 4846, 4865, 5081, 5128, 5130, 5197, 5205, 5251, 5342, 5425, 5673, 5752, 5779, 5833, 5841, 5915, 5938, 6129, 6368, 6400, 6507, 6597, 6622, 6650, 6696, 6777, 6799, 6806, 6828, 6983, 7326, 7430, 7465, 7597, 7690, 7773, 7778, 7779, 7805, 7913, 8047, 8291, 8331, 8405, 8445, 8488, 8515, 8599, 8685, 8687, 8693, 8750, 8811, 8894, 8976, 9059, 9063, 9163, 9288, 9295, 9317, 9409, 9416, 9441, 9494, 9584, 9736, 9779, 9931, 9999], [-9905, -9888, -9689, -9629, -9583, -9495, -9372, -9196, -9195, -9081, -9070, -9025, -8991, -8653, -8565, -8225, -8225, -8111, -7972, -7773, -7309, -7199, -7137, -7131, -6954, -6838, -6750, -6185, -5979, -5756, -5725, -5681, -5483, -5470, -5171, -5034, -4784, -4647, -4573, -4437, -4419, -4266, -4242, -4138, -4050, -4008, -3985, -3895, -3642, -3316, -3255, -3162, -3067, -2843, -2793, -2685, -2562, -2476, -2096, -1825, -1805, -1694, -1626, -1623, -1313, -1269, -1264, -1182, -1148, -799, -450, -416, 118, 482, 577, 619, 664, 946, 947, 1088, 1135, 1194, 1245, 1325, 1384, 1428, 1518, 1557, 1812, 2019, 2131, 2168, 2303, 2323, 2345, 2395, 2454, 2454, 2702, 2835, 3165, 3402, 3430, 3504, 3693, 3740, 3953, 3964, 4009, 4233, 4255, 4796, 5078, 5090, 5316, 5490, 5541, 5599, 5863, 5907, 5957, 6009, 6102, 6195, 6335, 6345, 6355, 6703, 6786, 6881, 6914, 6948, 7054, 7200, 7310, 7331, 7619, 7667, 7910, 8252, 8431, 8435, 9116, 9207, 9390, 9466, 9506, 9583, 9677, 9726]], expected: -301.0 }
  constraints:
    - "0 ≤ m, n ≤ 10⁵"
    - "1 ≤ m + n"
    - "Both lists are sorted"
  hints:
    - "The median splits all values into a smaller half and a larger half. If you cut a at i, where must you cut b?"
    - "Binary search i in the shorter list; j = (m + n + 1) // 2 - i. The cut is right when a[i - 1] ≤ b[j] and b[j - 1] ≤ a[i]."
    - "lo, hi = 0, m; while lo <= hi: i = (lo + hi) // 2; j = half - i; aL = a[i-1] or -inf; aR = a[i] or inf; bL, bR likewise; if aL <= bR and bL <= aR: return max(aL, bL) if odd else (max(aL, bL) + min(aR, bR)) / 2; if aL > bR: hi = i - 1 else: lo = i + 1"
  complexity: { time: "O(log(min(m, n)))", space: "O(1)" }
---
Two database shards each return their values sorted. Return the median of all values together (the mean of the two middle values when the total is even). At least one shard is non-empty. Aim for O(log(min(m, n))).

```
a = [1, 3]
b = [2]
->  2.0

a = [1, 2]
b = [3, 4]
->  2.5
```
