---
id: coding-longest-rising-trend
title: Longest rising trend in a metric
category: coding
subcategory: dp
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [dp, binary-search, lis]
why_asked: "Longest increasing subsequence: the O(n²) DP is expected, the O(n log n) \"tails\" method separates strong candidates."
signals:
  - Gives the O(n²) DP first
  - Improves it with the tails array and binary search
  - Uses strict increase as stated
  - Can explain what the tails array holds
pitfalls:
  - Looks for a contiguous run instead of a subsequence
  - Allows equal values
  - Believes the tails array is itself a valid subsequence
follow_ups:
  - Return the subsequence itself.
  - Count how many longest subsequences there are.
references:
  - title: Longest increasing subsequence
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Longest_increasing_subsequence
    accessed: 2026-12-31
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
coding:
  signature: "longestRise(values: int[]) -> int"
  todo: "Return the length of the longest strictly increasing subsequence."
  examples:
    - { args: [[10, 9, 2, 5, 3, 7, 101, 18]], expected: 4 }
    - { args: [[7, 7, 7, 7]], expected: 1 }
  hidden:
    - { name: "empty", args: [[]], expected: 0 }
    - { name: "one value", args: [[3]], expected: 1 }
    - { name: "rising", args: [[1, 2, 3, 4, 5]], expected: 5 }
    - { name: "falling", args: [[5, 4, 3, 2, 1]], expected: 1 }
    - { args: [[0, 1, 0, 3, 2, 3]], expected: 4 }
    - { name: "long list", args: [[2394, 4575, 1319, 2126, 951, 3158, 2119, 1048, 8560, 6989, 6836, 6063, 7436, 818, 2899, 8744, 5292, 5251, 6640, 4581, 2668, 7493, 7347, 5727, 5375, 4215, 7262, 5335, 3271, 1004, 9257, 5957, 6237, 5403, 2718, 388, 1409, 7607, 8554, 19, 3209, 2756, 3415, 8654, 5838, 8205, 8950, 858, 774, 6455, 8024, 3514, 1477, 1010, 9099, 8593, 8786, 3125, 8483, 1115, 100, 7931, 7363, 1591, 602, 6001, 5250, 1104, 4967, 7103, 8905, 6240, 753, 2184, 7114, 4751, 8004, 4675, 7715, 4729, 1970, 1427, 8231, 2667, 5562, 9794, 7209, 3373, 1105, 4153, 7254, 9383, 9784, 6924, 565, 4356, 4869, 3613, 9086, 1964, 1113, 5419, 5567, 1556, 6415, 6335, 4306, 6046, 1565, 76, 8877, 4043, 7027, 8723, 3918, 6698, 3456, 2309, 3382, 215, 4400, 6513, 9972, 2586, 464, 5448, 5079, 6148, 6964, 5015, 7861, 9847, 6561, 1357, 8590, 3554, 9869, 9741, 6871, 8741, 6890, 1875, 116, 3819, 2983, 9398, 5972, 529, 1730, 2708, 9743, 759, 6859, 6666, 7536, 6711, 5186, 9796, 6316, 2117, 4821, 2172, 1448, 7213, 5225, 1805, 342, 8224, 1462, 2645, 1772, 1673, 3374, 2355, 1068, 361, 5241, 2873, 5063, 8872, 3439, 4582, 3021, 1186, 9095, 5321, 5148, 2488, 8831, 6232, 3269, 5871, 9748, 3805, 1067, 3886, 9592, 7861, 2776, 1982, 5098, 7636, 1535, 9029, 3621, 2546, 4341, 5261, 7470, 257, 2156, 7484, 5136, 1197, 5543, 4957, 6360, 4141, 8731, 5855, 8593, 5278, 1478, 9819, 2575, 5382, 1620, 1155, 9485, 6814, 8953, 5065, 1623, 1885, 1373, 4393, 6985, 8216, 254, 4666, 6315, 6083, 4417, 1222, 546, 6844, 2310, 9013, 8306, 6447, 2735, 3821, 6245, 9608, 8423, 5137, 7707, 2382, 7629, 6839, 4140, 9884, 8958, 5966, 9847, 7018, 7755, 1290, 6052, 1263, 5818, 6711, 4586, 2865, 1174, 4021, 3822, 7390, 2763, 6132, 4558, 1568, 3, 9471, 5869, 2387, 304, 2994, 1916, 7674, 3256, 5702, 6310, 8632, 3937, 3683, 4632, 3019, 3053, 3498, 2154, 5276, 5910, 9168, 9756, 7109, 5769, 8375, 1858, 7710, 9037, 41, 6274, 3597, 1215, 260, 1245, 4885, 6249, 4134, 3163, 7753, 3589, 2191, 3199, 4978, 2939, 324, 9539, 4045, 592, 1576, 7560, 1558, 8928, 1950, 9609, 372, 2542, 829, 4560, 4054, 1519, 6964, 8956, 203, 8339, 2681, 974, 3677, 3445, 5315, 1457, 9158, 3938, 2570, 8133, 505, 2246, 6543, 7465, 6934, 3224, 6887, 3263, 6894, 1075, 3575, 6367, 9048, 5097, 7912, 2200, 7510, 7297, 9478, 5492, 3592, 9453, 4489, 2797, 1127, 2572, 9065, 4456, 7911, 5584, 2811, 3290, 2708, 7362, 9152, 9015, 4061, 9111, 4056, 463, 5927, 7968, 5709]], expected: 34 }
  constraints:
    - "0 ≤ len(values) ≤ 2500 (4000 in the long test)"
    - "-10⁴ ≤ values[i] ≤ 10⁴"
  hints:
    - "For each reading, what is the longest rising subsequence that ends there?"
    - "The simple DP is best[i] = 1 + max(best[j]) over earlier, smaller readings, O(n²). Faster: keep tails[k] = the smallest last value of a rising subsequence of length k + 1."
    - "tails = []; for v in values: i = bisect_left(tails, v); if i == len(tails): tails.append(v) else: tails[i] = v; return len(tails)"
  complexity: { time: "O(n log n)", space: "O(n)" }
---
Given metric readings in time order, return the length of the longest strictly increasing subsequence (the readings need not be consecutive).

```
values = [10, 9, 2, 5, 3, 7, 101, 18]
->  4

values = [7, 7, 7, 7]
->  1
```
