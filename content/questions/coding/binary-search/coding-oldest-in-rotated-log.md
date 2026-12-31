---
id: coding-oldest-in-rotated-log
title: Oldest entry in a rotated log
category: coding
subcategory: binary-search
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [binary-search, rotated-array]
why_asked: Finding the rotation point is the simplest rotated-array question and tests comparing with the right end, not the left.
signals:
  - Compares the middle with the right end to choose a side
  - Handles a log that is not rotated
  - O(log n)
  - Explains why comparing with the left end is trickier
pitfalls:
  - Compares with the left end and fails on an unrotated list
  - Stops at mid - 1 and skips the minimum
follow_ups:
  - What if timestamps can repeat?
  - Return how many times the log was rotated.
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Binary search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Binary_search
    accessed: 2026-12-31
coding:
  signature: "oldestEntry(stamps: int[]) -> int"
  todo: "Return the smallest timestamp."
  examples:
    - { args: [[30, 40, 50, 10, 20]], expected: 10 }
    - { args: [[11, 13, 15, 17]], expected: 11 }
  hidden:
    - { name: "one entry", args: [[5]], expected: 5 }
    - { name: "two entries rotated", args: [[2, 1]], expected: 1 }
    - { name: "two entries sorted", args: [[1, 2]], expected: 1 }
    - { name: "smallest last", args: [[2, 3, 4, 5, 1]], expected: 1 }
    - { name: "smallest second", args: [[9, 1, 2, 3]], expected: 1 }
    - { name: "negative stamps", args: [[-1, 0, -5, -3]], expected: -5 }
    - { name: "long log", args: [[-1436, -1417, -1401, -1393, -1300, -1287, -1281, -1235, -1219, -1218, -1203, -1182, -1176, -1151, -1137, -1134, -1086, -1067, -1056, -1038, -1008, -990, -976, -946, -930, -928, -874, -834, -831, -810, -806, -775, -771, -746, -740, -712, -711, -699, -666, -640, -632, -613, -611, -606, -591, -532, -514, -481, -474, -471, -415, -401, -399, -336, -297, -269, -250, -245, -242, -229, -198, -178, -152, -103, -91, -66, -55, -42, 28, 29, 65, 80, 96, 98, 151, 168, 170, 197, 226, 232, 254, 283, 336, 351, 357, 386, 471, 475, 499, 500, 517, 566, 588, 591, 603, 641, 651, 665, 666, 691, 721, 763, 796, 808, 827, 885, 887, 890, 906, 934, 937, 959, 977, 1067, 1074, 1105, 1122, 1135, 1139, 1145, 1154, 1187, 1192, 1209, 1259, 1297, 1299, 1318, 1348, 1399, 1437, 1489, 1498, 1505, 1538, 1540, 1559, 1577, 1596, 1600, 1623, 1656, 1681, 1682, 1685, 1688, 1692, 1724, 1740, 1766, 1838, 1859, 1875, 1876, 1883, 1961, 1978, 1979, 1988, 2001, 2022, 2044, 2062, 2074, 2083, 2123, 2207, 2231, 2265, 2316, 2318, 2341, 2375, 2378, 2427, 2447, 2477, 2487, 2538, 2540, 2543, 2566, 2601, 2615, 2644, 2691, 2699, 2705, 2706, 2709, 2781, 2817, 2849, 2851, 2887, 2903, 2924, 2928, 2962, 2982, 3024, 3031, 3041, 3046, 3051, 3073, 3105, 3137, 3177, 3191, 3201, 3203, 3208, 3291, 3298, 3299, 3318, 3417, 3424, 3428, 3437, 3443, 3465, 3470, 3471, 3499, 3518, 3520, 3549, 3569, 3583, 3595, 3606, 3608, 3616, 3640, 3644, 3650, 3699, 3703, 3717, 3718, 3723, 3759, 3766, 3810, 3835, 3842, 3871, 3883, 3914, 3948, 3958, 3964, 3979, 4003, 4005, 4023, 4024, 4031, 4032, 4061, 4105, 4108, 4163, 4179, 4184, 4191, 4209, 4323, 4342, 4348, 4354, 4355, 4422, 4425, 4428, 4458, 4525, 4548, 4623, 4660, 4674, 4684, 4686, 4718, 4728, 4739, 4742, 4801, 4804, 4805, 4817, 4827, 4846, 4870, 4878, 4885, 4902, 4928, 4932, 4933, 4934, 4961, 4979, 4990, -4999, -4919, -4917, -4894, -4877, -4860, -4851, -4843, -4812, -4784, -4762, -4759, -4744, -4721, -4717, -4685, -4681, -4663, -4624, -4619, -4613, -4595, -4574, -4565, -4559, -4539, -4538, -4524, -4522, -4473, -4462, -4417, -4366, -4354, -4340, -4316, -4302, -4297, -4291, -4289, -4264, -4239, -4237, -4234, -4219, -4190, -4149, -4133, -4104, -4100, -4073, -4066, -4058, -4056, -4042, -4030, -4023, -4013, -3985, -3983, -3954, -3946, -3911, -3895, -3893, -3890, -3873, -3841, -3835, -3830, -3824, -3821, -3807, -3763, -3762, -3759, -3734, -3707, -3700, -3656, -3649, -3631, -3604, -3592, -3581, -3580, -3556, -3546, -3542, -3533, -3531, -3494, -3430, -3408, -3396, -3392, -3372, -3323, -3311, -3296, -3273, -3266, -3255, -3237, -3214, -3208, -3187, -3174, -3142, -3138, -3128, -3122, -3118, -3072, -3058, -3051, -3024, -3007, -3003, -2955, -2952, -2940, -2924, -2916, -2915, -2890, -2877, -2872, -2840, -2812, -2808, -2739, -2712, -2710, -2709, -2669, -2664, -2639, -2624, -2617, -2597, -2573, -2537, -2524, -2510, -2502, -2474, -2471, -2447, -2442, -2418, -2398, -2392, -2383, -2358, -2356, -2313, -2307, -2305, -2232, -2201, -2193, -2143, -2128, -2089, -2081, -2067, -2057, -2052, -2024, -2008, -1977, -1968, -1950, -1945, -1930, -1928, -1917, -1915, -1885, -1873, -1851, -1808, -1801, -1785, -1782, -1757, -1689, -1687, -1684, -1564, -1546, -1540, -1515]], expected: -4999 }
  constraints:
    - "1 ≤ len(stamps) ≤ 10⁵"
    - "Values are distinct"
  hints:
    - "Compare the middle entry with the last entry. What does it tell you about where the drop is?"
    - "If stamps[mid] > stamps[hi], the minimum is right of mid; otherwise it is mid or left of it."
    - "lo, hi = 0, n - 1; while lo < hi: mid = (lo + hi) // 2; if a[mid] > a[hi]: lo = mid + 1 else: hi = mid; return a[lo]"
  complexity: { time: "O(log n)", space: "O(1)" }
---
A circular log stores distinct timestamps in increasing order, but starts writing at an unknown position, so the list is a rotated sorted list. Return the smallest (oldest) timestamp in O(log n) time.

```
stamps = [30, 40, 50, 10, 20]
->  10

stamps = [11, 13, 15, 17]
->  11
```
