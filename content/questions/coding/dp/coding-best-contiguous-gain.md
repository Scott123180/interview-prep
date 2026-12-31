---
id: coding-best-contiguous-gain
title: Best run of consecutive daily gains
category: coding
subcategory: dp
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [dp, kadane, arrays]
why_asked: "Kadane’s algorithm: a one-pass DP that interviewers love because the brute force is obvious and the fix is elegant."
signals:
  - Keeps the best sum ending here and the best overall
  - Restarts when the running sum would hurt
  - Handles all-negative input
  - O(n) time, O(1) space
pitfalls:
  - Returns 0 for all-negative input
  - Tries every pair, O(n²)
follow_ups:
  - Return the start and end days.
  - The days wrap around in a circle.
references:
  - title: Maximum subarray problem
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Maximum_subarray_problem
    accessed: 2026-12-31
  - title: Programming Pearls, 2nd edition
    author: Jon Bentley
    publisher: Addison-Wesley
    year: 1999
coding:
  signature: "bestRun(gains: int[]) -> long"
  todo: "Return the largest sum of a non-empty run of consecutive days."
  examples:
    - { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 }
    - { args: [[5, 4, -1, 7, 8]], expected: 23 }
  hidden:
    - { name: "one day", args: [[-7]], expected: -7 }
    - { name: "all negative", args: [[-3, -1, -2]], expected: -1 }
    - { name: "all positive", args: [[1, 2, 3]], expected: 6 }
    - { name: "zeros", args: [[0, 0, 0]], expected: 0 }
    - { args: [[2, -1, 2, -1, 2]], expected: 4 }
    - { name: "large values", args: [[1000000000, 1000000000, -1, 1000000000]], expected: 2999999999 }
    - { name: "long list", args: [[-12, -47, -16, 65, 21, -44, -11, 70, -3, -89, 84, 52, 97, 52, -45, -29, 44, -82, 45, -25, -76, 31, 100, -24, 53, 38, -94, -80, 30, -87, 79, 96, 20, -1, 42, -13, -48, -85, -62, -62, -1, 49, -16, -92, 45, -38, -30, -10, 87, -39, 55, -25, -47, 89, -80, 93, 93, -96, -36, 76, 56, 25, -16, -38, -19, -90, 44, -63, -50, 56, -46, 48, -1, 29, -73, 68, 16, -93, -76, -49, -77, 78, 37, 55, -59, -99, -66, -7, 80, 35, -93, -38, -65, -79, -81, 24, 33, -24, -40, 82, -44, -46, -50, 65, 11, 26, -71, -22, 26, -6, 88, 41, 77, 91, 89, -91, 37, 13, -50, 72, 68, 97, 14, -53, 19, 91, 83, -3, -12, -72, 36, -71, -76, 43, 42, -71, 79, 9, 64, -22, 57, 47, 48, 16, -67, -65, -26, -85, 67, -42, -54, 73, -31, 85, 25, 26, 45, -38, 80, 77, -81, 23, -30, 80, 48, 83, 31, -55, -60, -8, 6, 51, 76, -90, 22, 81, 1, -85, 77, -72, 21, 33, -65, -37, -64, 20, -34, -33, -51, 30, -27, 63, 29, -90, 70, -42, -9, -56, -42, 23, -57, -69, -19, 50, -39, 59, 79, -25, 63, 66, 54, -50, 57, -68, -54, -47, -15, -37, -82, 2, -92, 56, -60, -73, -26, -5, 1, 96, -84, -71, 8, 81, -6, -10, -2, 65, 59, -93, 22, 30, -92, 66, 96, -85, 38, 48, 30, 41, 67, -92, 88, 6, -33, -52, -89, 60, 0, 35, 13, -3, -68, -64, -59, -59, -23, -75, 20, -13, -25, 83, 43, -97, -11, 56, 92, -28, -12, 83, 83, 20, -39, -21, 6, 51, 73, 30, -20, 7, -81, 29, -27, 34, 99, -27, 18, 13, -11, -16, -28, 75, -22, -27, -8, -81, 42, 58, 31, -37, 33, 82, 76, 59, -4, 9, 37, -7, -50, 41, -49, 64, -74, 5, 47, 2, -47, -11, -81, -76, -93, -30, -94, -69, -53, -5, 76, 62, 29, 22, -94, 66, 59, -43, -11, 26, 43, -7, 43, 57, 37, -84, 26, 29, -93, -62, -100, 62, 11, -71, 75, -43, -59, 12, -13, 14, 35, 11, 53, 48, -61, -57, -7, -6, 60, 26, 73, 65, 30, 32, -39, 3, -74, -1, 97, -100, 22, -36, 7, 3, 19, -83, 78, -80, -33, -21, 43, 53, -68, -73, -29, -72, 6, 53, 28, -30, 54, 57, -62, 95, 22, -78, 22, -83, 15, -89, -34, 44, 45, 23, -75, 37, -54, 21, -86, 49, -18, -43, -97, 76, -91, -83, 100, 100, -92, 34, -36, -66, -9, 96, 23, 85, 59, 28, 15, -21, -23, 28, 91, -18, -7, -40, -95, -52, -6, -99, 50, -5, -11, -47, -57, 78, -86, 96, 35, -43, -35, -34, -8, 63, -77, 19, 99, -94, -40, -2, 11, 21, -88, 40, 89, 61, -96, 65, 22, 55, -6, 28, 37, -91, 85, -67, 55, -5, -62, 63, 70, 19, -72, 80, -79, 22]], expected: 1077 }
  constraints:
    - "1 ≤ len(gains) ≤ 10⁵"
    - "-10⁹ ≤ gains[i] ≤ 10⁹"
  hints:
    - "Suppose you know the best run ending yesterday. What is the best run ending today?"
    - "The best run ending today is today alone or today added to the best run ending yesterday. Track that and the best seen."
    - "here = best = gains[0]; for g in gains[1:]: here = max(g, here + g); best = max(best, here); return best"
  complexity: { time: "O(n)", space: "O(1)" }
---
Given daily profit and loss figures, return the largest total of any non-empty run of consecutive days.

```
gains = [-2, 1, -3, 4, -1, 2, 1, -5, 4]
->  6

gains = [5, 4, -1, 7, 8]
->  23
```
