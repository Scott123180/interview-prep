---
id: coding-split-into-sprints
title: Split tasks into k sprints with the lightest heaviest sprint
category: coding
subcategory: binary-search
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [binary-search, search-on-answer, greedy]
why_asked: Binary search on the answer with a greedy feasibility check, where the hard part is seeing the monotone question at all.
signals:
  - Searches the largest sprint load between max(tasks) and sum(tasks)
  - "Checks a load greedily: fewest contiguous sprints with sums ≤ load"
  - Explains the monotonicity
  - O(n log(sum)); mentions the O(k · n²) DP
pitfalls:
  - Tries all ways to split, exponential
  - Checks feasibility by counting sprints off by one
  - Allows reordering tasks
follow_ups:
  - Return the split points.
  - Each sprint must have at least two tasks. What changes?
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Binary search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Binary_search
    accessed: 2026-12-31
coding:
  signature: "lightestHeaviest(tasks: int[], k: int) -> int"
  todo: "Return the smallest possible largest sprint total when tasks are split in order into k sprints."
  examples:
    - { args: [[7, 2, 5, 10, 8], 2], expected: 18 }
    - { args: [[1, 2, 3, 4, 5], 2], expected: 9 }
  hidden:
    - { name: "one sprint", args: [[3, 1, 4], 1], expected: 8 }
    - { name: "a sprint per task", args: [[3, 1, 4], 3], expected: 4 }
    - { name: "equal tasks", args: [[2, 2, 2, 2], 2], expected: 4 }
    - { name: "one heavy task", args: [[1, 1, 100, 1], 3], expected: 100 }
    - { args: [[1, 4, 4], 3], expected: 4 }
    - { name: "long list", args: [[561, 103, 22, 303, 329, 982, 700, 288, 169, 760, 418, 347, 738, 227, 775, 504, 157, 995, 381, 688, 358, 453, 745, 926, 156, 847, 301, 835, 693, 625, 58, 292, 742, 195, 75, 105, 613, 13, 28, 661, 435, 82, 12, 594, 360, 462, 508, 250, 651, 737, 921, 848, 31, 595, 129, 612, 926, 755, 701, 485, 38, 446, 800, 994, 194, 137, 555, 992, 117, 871, 752, 170, 307, 843, 470, 181, 309, 74, 58, 281, 585, 680, 178, 37, 681, 689, 110, 940, 845, 636, 895, 385, 827, 46, 237, 747, 422, 865, 268, 825, 764, 68, 182, 216, 570, 757, 340, 733, 418, 723, 819, 675, 159, 496, 6, 480, 632, 376, 499, 97, 832, 680, 288, 863, 215, 935, 734, 436, 730, 365, 562, 299, 466, 22, 597, 294, 88, 447, 289, 742, 975, 669, 877, 980, 892, 746, 161, 688, 147, 103, 533, 500, 852, 121, 898, 279, 190, 940, 997, 2, 5, 861, 155, 934, 491, 664, 889, 251, 495, 383, 749, 81, 462, 939, 166, 802, 518, 973, 989, 880, 61, 364, 819, 272, 318, 759, 633, 650, 380, 693, 410, 459, 662, 928, 905, 851, 177, 15, 587, 192], 25], expected: 4350 }
  constraints:
    - "1 ≤ k ≤ len(tasks) ≤ 10⁴"
    - "0 ≤ tasks[i] ≤ 10⁶"
  hints:
    - "If every sprint can stay under L, can it also stay under L + 1? What is the smallest L worth trying?"
    - "Binary search L between max(tasks) and sum(tasks). For one L, fill sprints greedily and count how many you need; it works if the count ≤ k."
    - "def sprints(L): count, load = 1, 0; for t in tasks: if load + t > L: count += 1; load = 0; load += t; return count; lo, hi = max(tasks), sum(tasks); while lo < hi: mid = (lo + hi) // 2; if sprints(mid) <= k: hi = mid else: lo = mid + 1; return lo"
    - "Fewer sprints than k is fine: any sprint with more than one task can be split without raising the maximum."
  complexity: { time: "O(n log(sum of tasks))", space: "O(1)" }
---
Tasks with given efforts must be split, in order, into exactly k non-empty sprints. Return the smallest possible value of the largest sprint total.

```
tasks = [7, 2, 5, 10, 8]
k     = 2
->  18

tasks = [1, 2, 3, 4, 5]
k     = 2
->  9
```
