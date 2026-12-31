---
id: coding-kth-highest-score
title: The k-th highest score
category: coding
subcategory: heaps
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [heap, top-k, quickselect]
why_asked: A top-k question with three good answers (sort, size-k heap, quickselect); interviewers look for the trade-offs, not just one.
signals:
  - Keeps a min-heap of size k, O(n log k)
  - Mentions quickselect with O(n) average time and its worst case
  - Counts duplicates as separate scores
  - Compares with sorting, O(n log n)
pitfalls:
  - Uses a max-heap of all n values and pops k times without noting the cost
  - Removes duplicates
  - "Off by one: returns the (k + 1)-th"
follow_ups:
  - Scores arrive as a stream. Report the k-th highest after each one.
  - k is close to n. Which approach is best now?
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Quickselect
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Quickselect
    accessed: 2026-12-31
  - title: Heap (data structure)
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Heap_(data_structure)
    accessed: 2026-12-31
coding:
  signature: "kthHighest(scores: int[], k: int) -> int"
  todo: "Return the k-th highest score (duplicates count)."
  examples:
    - { args: [[3, 2, 1, 5, 6, 4], 2], expected: 5 }
    - { args: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expected: 4 }
  hidden:
    - { name: "one score", args: [[7], 1], expected: 7 }
    - { name: "k is n", args: [[4, 1, 3], 3], expected: 1 }
    - { name: "duplicates", args: [[5, 5, 3], 2], expected: 5 }
    - { name: "negative scores", args: [[-1, -7, -3], 1], expected: -1 }
    - { name: "all equal", args: [[2, 2, 2, 2], 3], expected: 2 }
    - { name: "long list", args: [[-8582, -5279, -869, -2797, -6237, -911, -9152, 849, 141, -7070, -9529, 796, 8043, 9907, -4314, 8627, 7821, -9425, 4252, 4213, -794, -7643, -9439, 5343, 1464, -3973, -6979, 6713, -2236, -6110, 5242, -2668, 5309, 6492, 3468, 1826, -1444, 6119, 1057, -5066, -6619, 8808, 8979, -3691, 5509, -6471, -9746, 5680, 5911, -5565, 8680, 9945, -6318, -8729, 8476, 1652, 1640, 3203, 9748, 6864, 2848, -3670, 259, 7197, -2317, -7725, -4134, -5652, 5466, -9767, -9895, 6552, -5816, 4910, 3404, 1585, -1775, 9749, -4861, 8575, -5904, 5052, 3774, -6851, -3509, -6396, 6943, -1092, -5746, 7135, -3981, 5605, 181, 6754, 2925, 5398, 8166, 1211, -5967, 8692, 4110, -9779, 1774, -5111, -8384, 1307, -8809, 8969, 7241, -2123, 9335, 9034, 4996, -83, -3007, 7088, -3732, 9039, -547, 986, -29, 1188, 5935, -8375, -1078, -4072, -5989, -7941, -5488, -6142, -231, 1441, -9711, -6583, 9882, 597, 696, -4795, 8431, -2639, -4376, -3567, -6047, -8049, 3172, 9749, -5412, -5359, -7023, 5370, -8462, -8586, -383, -5260, 54, 4996, 5518, 8241, -6731, -8972, 7884, -5383, 1168, -9808, -9303, 1174, -2963, -7399, 8716, -9075, -7909, -6095, 6557, -3398, -9016, -9422, -3620, 8630, -2552, 7127, -7679, -9382, 3627, 5483, -7112, 9920, -1059, -4902, 1587, 4596, -6080, -5350, 6690, 6498, 468, 256, -7247, 7332, 3658, -5823, -89, -9130, -5030, -8080, -7410, 3671, -2621, 905, 1980, 8371, 1028, 8499, 8468, -629, -1243, 1785, -4278, 3967, -4526, 8741, -3485, -6154, 8357, 6400, 3334, -2601, 2553, 3706, 1008, -4535, 4712, 4668, 1648, 6197, -4804, 8267, 3911, 4694, -3463, -2509, 2308, 5228, -798, 6284, 5084, 6825, -6021, 6642, -903, 4371, -6654, -6611, 5100, 7141, -7849, 7719, 9501, -9349, -3190, 6103, -7739, -4769, -8442, -4435, -7273, 6885, 3387, -1996, -9074, 7176, 1230, -4687, -8692, -5148, -3892, 138, 5438, -7724, 4950, 72, 2842, 1625, -819, 1004, 860, 1818, -8936, 3445, -1822, -6282, -7875, -1568, 4845, -4422, -2008, 6619, 1728, -4819, 2568, -2740, 6289, 6919, 3842, -4257, -3985, -9989, 4474, -1017, -6444, -7659, -8922, 6266, 824, -3591, 7106, -95, 47, -1975, 7021, -3362, -7817, 602, 5286, 4513, 3207, 8812, -6722, 8411, -7307, 26, 3376, -1135, 2608, 6295, -6069, -4046, 9666, 8570, 5692, 6710, -9601, -72, -5890, 5523, 5351, -4722, -2422, -3269, 8654, 5270, 6764, -7601, 7892, -7203, -6533, -1582, 602, -5369, -5283, -9509, -1231, 7453, -5547, 3891, -73, -5234, 267, -5561, -8314, -3702, 5655, -3434, 8994, -7527, -5686, -1282, 1212, 6645, -8203, -3954, -3690, -3200, -4674, 3771, -910, 3565, 6379, 9908, 2317, -3464, -8127, -9263, 6000, -2267, -587, -3614, 7624, -3431, 9437, 9245, -5271, 7755, 8862, 4415, 6661, 4603, 1254, 3986, -8247, 1204, -4579, -6454, 2265, 924, 1417, 5846, -6347, 5952, -97, 1597, 9373, -9907, -8153, 4374, -2107, -5217, 3502, 9798, -6319, -2437, 25, 2330, 5998, 2018, -4410, -6165, 5361, 3234, -6022, 2875, -6427, -7608, 3390, 812, -9417, 4549, -7296, -3082, 6870, -3233, -7909, 5515, -6309, -6095, 2665, -6903, -9319, 7523, 8923, 3732, 1231, 880, 3781, 5178, 4159, 9410, 2851, -8744, 8576, 507, 6169, 5069, -1860, 432, -2590, 2725, -1940, 1036, -999, 8414, 9063, 1494, -9452, 5643, 4127, 3715, -4601, -5659, -7521, 1536, 5278, -659, 4294, -5868, 5744, -5144, -9553, 825, -3696, 4905], 1234], expected: -9989 }
  constraints:
    - "1 ≤ k ≤ len(scores) ≤ 10⁵"
    - "-10⁴ ≤ scores[i] ≤ 10⁴"
  hints:
    - "You only need to remember the k highest scores seen so far. Which of them would you throw out first?"
    - "Keep a min-heap of at most k scores. Push each score; if the heap grows past k, pop the smallest. The heap’s top is the answer."
    - "heap = []; for s in scores: heappush(heap, s); if len(heap) > k: heappop(heap); return heap[0]"
  complexity: { time: "O(n log k)", space: "O(k)" }
---
Given exam scores and k, return the k-th highest score, counting repeated scores separately (so in [5, 5, 3] the 2nd highest is 5).

```
scores = [3, 2, 1, 5, 6, 4]
k      = 2
->  5

scores = [3, 2, 3, 1, 2, 4, 5, 5, 6]
k      = 4
->  4
```
