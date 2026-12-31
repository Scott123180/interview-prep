---
id: coding-best-week
title: Best run of k consecutive days
category: coding
subcategory: two-pointers
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [sliding-window, arrays]
why_asked: "The fixed-size sliding window: add the entering value and drop the leaving one, instead of re-summing each window."
signals:
  - Sums the first window, then slides by adding one value and removing one
  - O(n) time, O(1) space
  - Handles k equal to the length
  - Uses negative values correctly
pitfalls:
  - Sums every window from scratch, O(n · k)
  - Starts the best value at 0, which is wrong when all sums are negative
follow_ups:
  - Return the start day of the best window.
  - Find the best window of any length (Kadane).
references:
  - title: Data Structures and Algorithms Introduction
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/code
    accessed: 2026-12-31
  - title: Tech Interview Handbook
    author: Yangshun Tay
    publisher: GitHub
    url: https://github.com/yangshun/tech-interview-handbook
    accessed: 2026-12-31
coding:
  signature: "bestWindow(sales: int[], k: int) -> int"
  todo: "Return the largest total of k consecutive values."
  examples:
    - { args: [[2, 1, 5, 1, 3, 2], 3], expected: 9 }
    - { args: [[4, -1, 2], 1], expected: 4 }
  hidden:
    - { name: "window is everything", args: [[1, 2, 3], 3], expected: 6 }
    - { name: "all negative", args: [[-5, -2, -9], 2], expected: -7 }
    - { name: "one day", args: [[7], 1], expected: 7 }
    - { name: "best at the end", args: [[1, 1, 1, 9, 9], 2], expected: 18 }
    - { args: [[3, -2, 7, -4, 1, 6], 3], expected: 8 }
    - { name: "long list", args: [[3, -58, 51, 46, 73, 96, -33, -19, -15, 4, 29, -64, -20, 55, 44, -17, 58, -50, 38, -28, -80, -94, -69, 57, -9, 0, -47, -67, 34, 1, 31, -100, -41, 13, -64, 56, -79, -78, -69, -44, 77, 73, -94, -94, 60, 2, -70, -30, 24, -30, -25, 0, 82, -39, 81, 31, -75, -42, -69, 19, -46, -52, -58, 59, 99, -50, -24, -76, -8, 93, -22, -53, 98, -91, 34, -39, 1, -62, 80, 92, -27, 22, -8, -58, 70, 95, 18, 42, -79, 18, 55, -98, -77, -47, -43, 30, 24, 84, -20, -74, -78, -2, 98, 55, 47, 9, 43, 81, -4, -42, 47, 68, 13, 45, -76, -32, -54, 45, 44, -39, 93, 78, 5, -56, -70, -77, -1, 2, 51, 43, -31, 77, 84, 95, -77, -55, -20, -78, 55, 61, 61, -28, -14, 71, 22, 86, -41, 38, 82, 99, 98, -15, -98, -37, -3, -13, -93, -93, 37, 27, -44, 64, -49, 28, -56, 51, 28, 58, 5, 71, -18, -34, -89, 57, -4, -97, 68, 57, 8, -71, -40, 67, -52, 26, -21, 90, -60, 99, 87, -48, 73, -46, 71, -32, -98, 29, 96, 13, 31, -88, -73, 32, -66, 98, -60, 96, 97, -74, -84, -7, 83, 29, -33, 66, -75, -7, 14, -39, -77, -55, 13, -84, 3, 11, 11, 12, -29, -13, 29, -12, -11, 10, 9, 87, -61, 9, -78, -90, -29, -10, 64, -7, -22, 12, -90, -52, -87, 4, -26, -17, -69, -27, 39, -80, -67, 17, -8, 71, 62, -4, 67, 71, -79, 68, -80, 6, -83, -25, -77, -85, -87, 15, -97, -21, 12, 27, -93, -74, -29, 85, 55, 9, -99, 34, -58, 69, 70, -10, -68, -29, -16, 14, 50, 77, 25, 1, 79, -9, -4, -77, -83, -19, -42, 18, 10, -50, -72, 88, -18, 1, 75, -62, 1, -38, -84, -34, -68, 85, -57, 2, -13, 91, 12, 100, -52, -98, -42, -80, 69, -30, 18, -32, 62, 58, 31, 100, 56, -17, -42, 97, -58, 61, 62, 94, -91, 25, 58, 51, -97, -100, 55, -39, 38, 28, -1, -48, 26, -90, -51, -22, 67, 88, 59, -19, 70, -56, 84, 25, -10, 76, 12, -97, -74, 27, 53, -7, 78, -29, -8, -79, 86, -71, -35, 36, -58, 57, -27, 51, 13, 16, 69, -27, 54, -40, 38, 11, -28, 19, -97, -80, 58, -18, -20, -4, -59, 98, 33, -86, -87, -71, 9, 39, 54, 36, 34, -45, 4, -8, -79, -50, 88, 29, -3, 62, 58, -57, -69, 61, -40, -20, -95, -24, 72, 76, -99, 62, -6, 77, -20, -9, 45, -40, -17, 37, -96, 96, 61, -41, -55, 84, -11, -66, 68, 70, -17, -33, -74, 95, 42, 0, -84, -45, 58, -34, 49, 63, 15, 83, 80, 32, -95, 69, 55, 96, 74, -13, 21, 49, -29, -10, -17, -70, 58, 78, -69, 6, 26, -9, 55, -5, -48, -90, 94, -53, -82, -16, -71, 98, -88, 10], 50], expected: 999 }
  constraints:
    - "1 ≤ k ≤ len(sales) ≤ 10⁵"
    - "-10⁴ ≤ sales[i] ≤ 10⁴"
  hints:
    - "Two neighboring windows share all but two days. What changes when you slide one step?"
    - "Sum the first k days. Then for each next day, add it and subtract the day that falls out; keep the maximum."
    - "window = sum(sales[:k]); best = window; for i in range(k, n): window += sales[i] - sales[i - k]; best = max(best, window); return best"
  complexity: { time: "O(n)", space: "O(1)" }
---
Given daily sales and a window length k, return the largest total of any k consecutive days.

```
sales = [2, 1, 5, 1, 3, 2]
k     = 3
->  9

sales = [4, -1, 2]
k     = 1
->  4
```
