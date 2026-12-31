---
id: coding-grow-capital
title: Grow capital with at most k projects
category: coding
subcategory: heaps
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [heap, greedy, sorting]
why_asked: "A greedy with two structures: sort by required capital and keep a max-heap of affordable profits, a common shape for scheduling problems."
signals:
  - Sorts projects by required capital
  - Moves affordable projects into a max-heap by profit as capital grows
  - Picks the best affordable project k times, stopping early when none is affordable
  - O(n log n + k log n)
pitfalls:
  - Rescans all projects each round, O(k · n)
  - Picks by profit without checking affordability
  - Does not stop when nothing is affordable
follow_ups:
  - Projects take time and can run in parallel. What then?
  - Return which projects were chosen.
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Greedy algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Greedy_algorithm
    accessed: 2026-12-31
coding:
  signature: "growCapital(k: int, capital: long, profits: int[], needs: int[]) -> long"
  todo: "Return the largest capital after finishing at most k projects."
  examples:
    - { args: [2, 0, [1, 2, 3], [0, 1, 1]], expected: 4 }
    - { args: [3, 0, [1, 2, 3], [0, 1, 2]], expected: 6 }
  hidden:
    - { name: "nothing affordable", args: [3, 0, [5], [1]], expected: 0 }
    - { name: "k is zero", args: [0, 10, [5, 6], [0, 0]], expected: 10 }
    - { name: "more k than projects", args: [5, 1, [1, 1], [0, 1]], expected: 3 }
    - { name: "large capital", args: [2, 1000000000, [1000000000, 1000000000], [0, 0]], expected: 3000000000 }
    - { args: [3, 1, [5, 1, 2, 9], [3, 0, 1, 7]], expected: 17 }
    - { name: "many projects", args: [20, 5, [272, 262, 797, 183, 426, 430, 852, 293, 727, 261, 824, 359, 650, 752, 754, 797, 753, 350, 218, 520, 152, 802, 967, 441, 122, 11, 345, 671, 228, 560, 942, 142, 113, 635, 482, 745, 600, 114, 539, 16, 48, 683, 692, 717, 275, 238, 599, 523, 397, 813, 556, 774, 793, 666, 249, 460, 670, 394, 270, 268, 19, 344, 852, 165, 656, 263, 464, 547, 435, 156, 415, 973, 562, 328, 344, 569, 966, 940, 793, 842, 951, 920, 791, 634, 261, 181, 813, 904, 944, 571, 838, 623, 959, 559, 317, 609, 716, 378, 193, 451, 385, 259, 298, 135, 921, 644, 302, 709, 384, 780, 824, 789, 476, 256, 488, 377, 203, 10, 199, 353, 206, 925, 973, 347, 519, 18, 743, 773, 16, 36, 55, 636, 137, 480, 135, 650, 2, 805, 201, 669, 129, 248, 98, 634, 288, 777, 109, 425, 3, 472, 510, 403, 550, 282, 830, 903, 159, 265, 980, 609, 718, 704, 921, 995, 347, 342, 167, 871, 114, 415, 245, 94, 262, 246, 968, 899, 760, 997, 398, 250, 889, 348, 139, 489, 472, 52, 816, 19, 404, 347, 605, 63, 578, 763, 213, 301, 166, 126, 939, 768], [124, 1365, 1539, 1868, 219, 1120, 840, 1302, 562, 1563, 1919, 887, 478, 173, 1780, 816, 1479, 1499, 1844, 1734, 355, 1343, 344, 999, 1989, 11, 959, 762, 272, 222, 1717, 296, 758, 735, 199, 701, 1077, 56, 455, 1782, 31, 242, 1294, 1189, 914, 1281, 1747, 1507, 1161, 1085, 468, 1740, 630, 88, 487, 1229, 740, 1611, 1268, 864, 759, 351, 861, 1163, 757, 927, 412, 129, 786, 266, 1837, 232, 841, 98, 516, 2000, 872, 87, 134, 937, 1618, 244, 163, 194, 752, 1359, 1876, 931, 1064, 1857, 1111, 1243, 1435, 1818, 901, 1925, 982, 608, 135, 1546, 1286, 48, 546, 1880, 533, 770, 245, 1932, 1992, 1730, 1603, 1377, 1150, 1458, 1239, 1544, 723, 1734, 35, 1068, 471, 558, 1148, 8, 687, 456, 1372, 1701, 403, 744, 1566, 1340, 488, 682, 1542, 476, 517, 549, 997, 827, 630, 418, 28, 204, 1885, 1528, 754, 1901, 1616, 1765, 492, 1573, 974, 430, 866, 815, 510, 580, 900, 242, 282, 1063, 1574, 1212, 979, 13, 1212, 910, 1218, 730, 1775, 329, 475, 1173, 1303, 93, 1290, 382, 231, 1466, 674, 1992, 968, 1159, 1457, 40, 196, 1118, 937, 840, 134, 1506, 1521, 3, 1295, 506, 17, 1049, 1372, 879]], expected: 18853 }
  constraints:
    - "0 ≤ k ≤ 10⁵"
    - "0 ≤ capital ≤ 10⁹"
    - "1 ≤ len(profits) = len(needs) ≤ 10⁵"
    - "0 ≤ profits[i], needs[i] ≤ 10⁹"
  hints:
    - "With the capital you have now, which project should you pick? What becomes affordable after it?"
    - "Sort projects by need. Keep a max-heap of profits of projects you can afford; each round add newly affordable ones and take the top."
    - "order = sorted(zip(needs, profits)); i = 0; heap = []; for _ in range(k): while i < n and order[i][0] <= capital: push(-order[i][1]); i += 1; if not heap: break; capital -= pop(); return capital"
  complexity: { time: "O(n log n + k log n)", space: "O(n)" }
---
A studio starts with some capital. Project i needs needs[i] capital to start (it is not spent) and adds profits[i] when finished. Projects run one at a time and each can be done once. Return the largest capital after finishing at most k projects.

```
k       = 2
capital = 0
profits = [1, 2, 3]
needs   = [0, 1, 1]
->  4

k       = 3
capital = 0
profits = [1, 2, 3]
needs   = [0, 1, 2]
->  6
```
