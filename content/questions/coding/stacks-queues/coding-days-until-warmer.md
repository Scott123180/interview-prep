---
id: coding-days-until-warmer
title: Days until a warmer reading
category: coding
subcategory: stacks-queues
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [monotonic-stack, arrays]
why_asked: "Introduces the monotonic stack: keep indexes still waiting for an answer, and settle them when a larger value arrives."
signals:
  - Keeps a stack of indexes with falling temperatures
  - Pops and answers every index colder than the current day
  - Explains why each index is pushed and popped once, O(n)
  - Leaves 0 for days never followed by a warmer one
pitfalls:
  - Scans forward from every day, O(n²)
  - Stores temperatures instead of indexes and cannot compute distances
  - Pops on equal temperatures, which are not warmer
follow_ups:
  - Find the previous warmer day instead.
  - Readings arrive as a stream. What can you answer and when?
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Data Structures and Algorithms Introduction
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/code
    accessed: 2026-12-31
coding:
  signature: "daysUntilWarmer(temps: int[]) -> int[]"
  todo: "For each day, return how many days until a strictly warmer reading, or 0."
  examples:
    - { args: [[73, 74, 75, 71, 69, 72, 76, 73]], expected: [1, 1, 4, 2, 1, 1, 0, 0] }
    - { args: [[30, 40, 50]], expected: [1, 1, 0] }
  hidden:
    - { name: "one day", args: [[50]], expected: [0] }
    - { name: "falling", args: [[5, 4, 3]], expected: [0, 0, 0] }
    - { name: "equal readings", args: [[7, 7, 8]], expected: [2, 1, 0] }
    - { args: [[60, 50, 55, 45, 70]], expected: [4, 1, 2, 1, 0] }
    - { name: "negative readings", args: [[-5, -10, -3]], expected: [2, 1, 0] }
    - { name: "long list", args: [[0, -10, 31, 25, -9, -5, -10, -11, 11, -12, 17, -12, 26, 10, 23, 1, 16, -14, 8, -1, 16, 18, -18, 28, -1, -8, 15, -6, 15, 10, 11, 30, -9, 12, 14, 5, 0, -16, 2, 16, 27, 12, -12, -9, -8, 14, 35, 33, 30, -9, 12, 34, 27, 18, -18, -16, 35, -7, -4, -7, 35, 39, 30, -4, 10, -18, -19, 28, 31, -10, 6, 28, -20, -20, 40, 1, 25, 8, 19, -4, -10, -7, -4, -16, 3, 7, 22, 28, 27, -18, -19, 31, 33, -7, 9, -5, 15, 34, 13, 15, -4, 9, 28, -16, 21, 19, -13, 14, -2, 5, 23, 39, -11, 8, 37, -3, -9, -7, 13, 35, -20, 5, 39, -9, 9, 23, 18, 7, 25, 32, 23, 14, 35, 6, -19, 40, 23, 6, 24, 20, -13, 24, 31, 8, 9, 8, 0, -16, 21, -19, -19, 12, 3, 10, 6, 12, 1, 12, 25, 30, -1, 7, 14, -19, -14, 25, -2, 37, 35, -17, 12, 4, -13, -19, 20, -8, 28, 10, -1, 19, -3, 20, 18, 9, -13, -1, 29, 28, 7, -17, 8, -15, -7, 38, 0, 25, 28, -20, 17, 14, 18, -20, 0, 24, 37, 5, 37, 34, -16, -9, 4, 23, 32, 10, -9, -5, 19, 7, -8, 26, -2, 32, 16, 31, -20, 31, 25, 18, -5, 6, -9, 16, 36, -12, 2, 40, 7, -19, 3, -2, 40, 34, -18, 32, -15, -5, 3, 9, 18, -8, 36, 13, 8, 27, 0, 17, -12, -7, -20, -2, 8, 10, -5, -2, 13, -15, 11, 12, -14, 8, 21, 31, 23, 7, 11, 24, 22, 19, -16, -9, 3, 14, 25, 37, -9, -18, 4, 28, 12, 7, 34, 34, 24, 10, -2, 12, -11, 40, 24, 9, 20, -9, -3, 13, 16, 32, 13, 20, 27, -3, -18, -19, 19, 23, 38, 12, -18, -16, -2, 23, 12, 29, 11, 35, 11, 2, 19, 9, 38, 12, 19, 12, -1, -7, -14, -12, -11, -11, 29, -17, 38, 11, -20, 0, 35, 22, 18, -3, -14, 23, -13, 19, 20, 30, 36, 3, 39, 28, -10, 22, -5, -2, 7, 16, 32, 32, 7, 5, 19, 36, 8, 19, -3, 25, -6, -15, -1, 23, 0, -12, -12, -7, -15, 37, -11, -16, 18, -19, -12, -17, 27, 39, 13, 31, -3, 14, -14, 1, -16, -2, -16, 20, -1, -11, -10, 11, 26, 28, -13, 12, 33, 15, 35, -11, -11, 10, 35, -6, -3, -18, 24, 1, -14, 10, -5, 31, 39, -17, 32, 26, 20, 11, 37, 9, 9, 17, -8, 24, -12, 28, 9, 30, 10, 25, -10, -6, 31, -13, 10, -14, 1, 12, -9, -8, 33, -14, 18, -16, 35, -6, 23, 18, -12, -18, -10, 20, -15, 39, 31, -6, -11, 32, 10, 27, 7, -14, 26, 7, -16, 4, 8, 28, 40, 37, 9, -4, 35, 19, 36, 29, -3, 27, 17, 34, -17, 8, 25, 20, 24, -2]], expected: [2, 1, 44, 9, 1, 3, 2, 1, 2, 1, 2, 1, 11, 1, 9, 1, 5, 1, 2, 1, 1, 2, 1, 8, 2, 1, 5, 1, 3, 1, 1, 15, 1, 1, 5, 4, 2, 1, 1, 1, 6, 4, 1, 1, 1, 1, 15, 4, 3, 1, 1, 5, 4, 3, 1, 1, 5, 1, 2, 1, 1, 13, 6, 1, 3, 2, 1, 1, 6, 1, 1, 3, 2, 1, 0, 1, 11, 1, 8, 5, 1, 1, 2, 1, 1, 1, 1, 4, 3, 2, 1, 1, 5, 1, 2, 1, 1, 14, 1, 3, 1, 1, 9, 1, 6, 5, 1, 3, 1, 1, 1, 24, 1, 1, 8, 3, 1, 1, 1, 3, 1, 1, 13, 1, 1, 3, 2, 1, 1, 3, 2, 1, 3, 2, 1, 0, 2, 1, 4, 2, 1, 1, 25, 1, 4, 3, 2, 1, 10, 2, 1, 7, 1, 2, 1, 3, 1, 1, 1, 8, 1, 1, 3, 1, 1, 2, 1, 26, 25, 1, 4, 3, 2, 1, 2, 1, 10, 2, 1, 2, 1, 5, 4, 3, 1, 1, 7, 6, 2, 1, 3, 1, 1, 42, 1, 1, 8, 1, 2, 1, 3, 1, 1, 1, 31, 1, 29, 25, 1, 1, 1, 1, 20, 3, 1, 1, 3, 2, 1, 2, 1, 11, 1, 9, 1, 7, 6, 5, 1, 2, 1, 1, 3, 1, 1, 0, 4, 1, 2, 1, 0, 9, 1, 7, 1, 1, 1, 1, 2, 1, 33, 2, 1, 18, 1, 15, 1, 2, 1, 1, 1, 3, 1, 1, 6, 1, 1, 3, 1, 1, 1, 12, 3, 1, 1, 7, 6, 5, 1, 1, 1, 1, 1, 14, 2, 1, 1, 3, 2, 1, 7, 6, 5, 2, 1, 2, 1, 0, 7, 1, 5, 1, 1, 1, 1, 9, 1, 1, 6, 3, 2, 1, 1, 1, 42, 4, 1, 1, 1, 2, 1, 2, 1, 5, 2, 1, 2, 1, 28, 1, 8, 7, 6, 5, 1, 1, 2, 1, 2, 1, 16, 3, 1, 1, 10, 4, 3, 2, 1, 4, 1, 1, 1, 1, 2, 1, 126, 7, 1, 5, 1, 1, 1, 1, 5, 4, 2, 1, 1, 14, 1, 2, 1, 10, 2, 1, 1, 6, 5, 2, 1, 2, 1, 8, 2, 1, 4, 1, 2, 1, 1, 91, 1, 17, 1, 6, 1, 4, 1, 2, 1, 5, 3, 1, 1, 1, 1, 3, 1, 1, 2, 1, 14, 2, 1, 1, 10, 1, 2, 1, 5, 2, 1, 2, 1, 1, 56, 1, 4, 3, 2, 1, 35, 2, 1, 2, 1, 2, 1, 2, 1, 5, 1, 3, 1, 1, 8, 1, 3, 1, 1, 3, 1, 1, 4, 1, 2, 1, 9, 1, 7, 4, 2, 1, 1, 2, 1, 15, 3, 2, 1, 11, 1, 8, 2, 1, 5, 3, 1, 1, 1, 1, 0, 0, 2, 1, 2, 1, 0, 4, 1, 2, 1, 0, 1, 1, 0, 1, 0, 0] }
  constraints:
    - "1 ≤ len(temps) ≤ 10⁵"
    - "-100 ≤ temps[i] ≤ 100"
  hints:
    - "When a warm day arrives, which earlier days does it answer at once?"
    - "Keep a stack of indexes whose answer is not known yet; their temperatures fall from bottom to top. Pop while the current day is warmer than the top."
    - "out = [0] * n; stack = []; for i, t in enumerate(temps): while stack and temps[stack[-1]] < t: j = stack.pop(); out[j] = i - j; stack.append(i); return out"
  complexity: { time: "O(n)", space: "O(n)" }
---
Given daily temperature readings, return for each day how many days you wait for a strictly warmer reading. Use 0 if no later day is warmer.

```
temps = [73, 74, 75, 71, 69, 72, 76, 73]
->  [1, 1, 4, 2, 1, 1, 0, 0]

temps = [30, 40, 50]
->  [1, 1, 0]
```
