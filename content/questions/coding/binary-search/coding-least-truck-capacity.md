---
id: coding-least-truck-capacity
title: Smallest truck that ships everything in time
category: coding
subcategory: binary-search
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [binary-search, search-on-answer, greedy]
why_asked: "Binary search on the answer: candidates who see a monotone yes/no question over capacities solve it cleanly; others try DP."
signals:
  - Sees that if capacity c works, every larger capacity works
  - Searches between max(weight) and sum(weights)
  - Checks a capacity greedily in O(n)
  - O(n log(sum)) overall
pitfalls:
  - Starts the search below the heaviest package
  - Reorders packages, which the statement forbids
  - Off by one in the days count of the greedy check
follow_ups:
  - Return which packages go on each day.
  - Several trucks per day. What changes?
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Binary search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Binary_search
    accessed: 2026-12-31
coding:
  signature: "leastCapacity(weights: int[], days: int) -> int"
  todo: "Return the smallest daily capacity that ships every package in order within days."
  examples:
    - { args: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5], expected: 15 }
    - { args: [[3, 2, 2, 4, 1, 4], 3], expected: 6 }
  hidden:
    - { name: "one day", args: [[4, 5, 6], 1], expected: 15 }
    - { name: "a day per package", args: [[4, 5, 6], 3], expected: 6 }
    - { name: "more days than packages", args: [[7, 2], 5], expected: 7 }
    - { name: "one package", args: [[9], 2], expected: 9 }
    - { args: [[1, 2, 3, 1, 1], 4], expected: 3 }
    - { name: "long list", args: [[21, 180, 180, 21, 287, 78, 347, 436, 103, 227, 190, 236, 266, 292, 429, 204, 254, 334, 142, 139, 22, 338, 336, 429, 34, 182, 178, 97, 12, 137, 239, 493, 82, 496, 218, 109, 408, 432, 328, 332, 232, 67, 106, 496, 290, 144, 475, 150, 29, 362, 148, 59, 365, 118, 296, 45, 97, 23, 128, 90, 132, 185, 279, 14, 117, 195, 210, 26, 269, 75, 258, 316, 377, 388, 126, 144, 409, 250, 141, 75, 221, 291, 411, 362, 213, 257, 129, 455, 462, 286, 461, 344, 240, 58, 394, 12, 387, 351, 132, 296, 382, 71, 76, 159, 351, 22, 455, 498, 3, 8, 156, 453, 302, 273, 324, 319, 492, 406, 253, 18, 57, 481, 423, 48, 247, 192, 271, 257, 177, 422, 304, 47, 338, 284, 306, 176, 374, 351, 289, 273, 297, 256, 292, 7, 176, 450, 135, 195, 66, 347, 394, 126, 455, 90, 61, 137, 224, 33, 459, 398, 274, 214, 299, 19, 471, 294, 164, 24, 341, 327, 139, 467, 109, 106, 308, 280, 248, 474, 135, 426, 295, 494, 362, 443, 11, 447, 154, 175, 153, 51, 132, 458, 474, 486, 375, 133, 284, 63, 24, 229, 28, 147, 78, 145, 336, 338, 389, 276, 74, 103, 406, 191, 182, 198, 96, 21, 370, 456, 320, 17, 495, 160, 312, 130, 102, 81, 305, 147, 223, 268, 231, 293, 17, 456, 123, 35, 461, 91, 124, 231, 357, 319, 77, 316, 3, 71, 251, 254, 55, 75, 485, 248, 316, 349, 135, 2, 222, 5, 253, 181, 372, 68, 168, 51, 186, 471, 264, 224, 372, 101, 385, 6, 497, 384, 179, 346, 80, 21, 479, 482, 314, 212, 117, 38, 259, 113, 168, 176, 344, 112, 104, 490, 78, 176, 193, 45, 228, 454, 432, 465], 37], expected: 2015 }
  constraints:
    - "1 ≤ days ≤ len(weights) ≤ 5 · 10⁴"
    - "1 ≤ weights[i] ≤ 500"
  hints:
    - "If a truck of capacity c can do it, can a bigger truck? What is the smallest capacity that could possibly work?"
    - "Binary search capacity between max(weights) and sum(weights). To test one capacity, fill each day greedily and count the days."
    - "def days_needed(c): d, load = 1, 0; for w in weights: if load + w > c: d += 1; load = 0; load += w; return d; lo, hi = max(w), sum(w); while lo < hi: mid = (lo + hi) // 2; if days_needed(mid) <= days: hi = mid else: lo = mid + 1; return lo"
  complexity: { time: "O(n log(sum of weights))", space: "O(1)" }
---
Packages must ship in the given order, one truckload per day, and a load may not exceed the truck capacity. Return the smallest capacity that ships everything within the given number of days.

```
weights = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
days    = 5
->  15

weights = [3, 2, 2, 4, 1, 4]
days    = 3
->  6
```
