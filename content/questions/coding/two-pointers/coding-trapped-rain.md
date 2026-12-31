---
id: coding-trapped-rain
title: Rain trapped between buildings
category: coding
subcategory: two-pointers
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [two-pointers, prefix-max, stack]
why_asked: Has three standard solutions (prefix maxima, a stack, two pointers); interviewers like to see you derive the water above one bar first.
signals:
  - "States the water above a bar: min(highest on the left, highest on the right) - its height"
  - Gets O(n) with prefix and suffix maxima, then O(1) space with two pointers
  - Explains why the side with the lower maximum can be settled
  - Tests rising, falling and flat skylines
pitfalls:
  - Scans left and right from every bar, O(n²)
  - Counts water above the end bars
  - Moves the wrong pointer in the two-pointer version
follow_ups:
  - Do it for a 2-D height map.
  - Solve it with a stack. When is that version handy?
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Data Structures and Algorithms Introduction
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/code
    accessed: 2026-12-31
coding:
  signature: "trappedRain(heights: int[]) -> int"
  todo: "Return the total units of water trapped after rain."
  examples:
    - { args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 }
    - { args: [[4, 2, 0, 3, 2, 5]], expected: 9 }
  hidden:
    - { name: "no buildings", args: [[]], expected: 0 }
    - { name: "one building", args: [[5]], expected: 0 }
    - { name: "rising", args: [[1, 2, 3]], expected: 0 }
    - { name: "falling", args: [[3, 2, 1]], expected: 0 }
    - { name: "one dip", args: [[3, 0, 3]], expected: 3 }
    - { name: "flat", args: [[2, 2, 2]], expected: 0 }
    - { args: [[5, 1, 2, 1, 5]], expected: 11 }
    - { name: "long skyline", args: [[26, 39, 30, 46, 24, 24, 22, 20, 43, 1, 12, 17, 33, 12, 23, 34, 17, 35, 32, 2, 47, 11, 15, 48, 36, 0, 42, 11, 41, 2, 7, 0, 26, 31, 27, 14, 18, 35, 17, 41, 3, 35, 16, 45, 45, 22, 16, 36, 12, 45, 6, 16, 46, 21, 30, 39, 48, 12, 32, 43, 44, 6, 20, 25, 50, 2, 19, 13, 47, 47, 30, 38, 35, 45, 6, 21, 24, 45, 42, 48, 11, 14, 36, 29, 1, 15, 34, 45, 36, 41, 12, 19, 46, 42, 30, 38, 20, 18, 30, 46, 28, 14, 14, 43, 46, 45, 46, 4, 49, 7, 11, 7, 2, 50, 29, 4, 5, 44, 34, 15, 48, 6, 29, 12, 13, 28, 48, 40, 39, 8, 0, 50, 30, 45, 6, 6, 23, 28, 1, 33, 6, 26, 23, 49, 38, 17, 3, 4, 42, 30, 33, 19, 5, 34, 25, 32, 36, 24, 50, 18, 15, 16, 44, 27, 18, 43, 34, 33, 44, 19, 23, 25, 38, 0, 23, 3, 34, 45, 50, 34, 49, 7, 17, 36, 6, 8, 41, 32, 48, 17, 25, 17, 13, 15, 7, 48, 42, 36, 3, 44, 3, 22, 39, 23, 26, 15, 29, 10, 15, 16, 42, 45, 0, 2, 3, 30, 38, 28, 20, 15, 18, 3, 47, 14, 11, 31, 13, 16, 18, 48, 7, 16, 9, 36, 8, 7, 6, 28, 25, 9, 21, 39, 4, 27, 44, 50, 31, 22, 18, 49, 15, 5, 12, 23, 42, 47, 4, 48, 30, 50, 42, 12, 38, 35, 12, 46, 48, 7, 23, 32, 49, 42, 19, 3, 9, 31, 4, 18, 27, 32, 16, 17, 35, 43, 6, 0, 14, 25, 43, 25, 32, 35, 34, 39, 12, 20, 29, 42, 9, 25]], expected: 6852 }
  constraints:
    - "0 ≤ len(heights) ≤ 2 · 10⁴"
    - "0 ≤ heights[i] ≤ 10⁵"
  hints:
    - "Look at one bar. How high can the water above it rise?"
    - "Water above bar i is min(max height to its left, max height to its right) - heights[i]. Prefix and suffix maxima give that in O(n)."
    - "left_max[i] = max(left_max[i - 1], h[i]); right_max likewise from the right; total = sum(min(left_max[i], right_max[i]) - h[i])"
    - "For O(1) space keep two pointers and the best height seen from each side; always settle the side whose best is lower, because its water level is already known."
  complexity: { time: "O(n)", space: "O(1) with two pointers" }
---
A skyline is a row of buildings, each 1 unit wide, with the given heights. After rain, water collects in the dips between buildings. Return how many units of water are trapped.

```
heights = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]
->  6

heights = [4, 2, 0, 3, 2, 5]
->  9
```
