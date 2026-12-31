---
id: coding-window-peaks
title: Peak load in every sliding window
category: coding
subcategory: stacks-queues
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [monotonic-queue, sliding-window, deque]
why_asked: "The monotonic deque: it shows whether you can keep only the candidates that can still be a maximum, for O(n) overall."
signals:
  - Keeps a deque of indexes with decreasing values
  - Drops indexes that left the window from the front
  - Drops smaller values from the back before pushing
  - O(n) time; mentions the heap alternative at O(n log n)
pitfalls:
  - Takes the max of each window again, O(n · k)
  - Stores values instead of indexes and cannot tell when one leaves the window
  - Keeps equal values badly and pops the wrong one
follow_ups:
  - Return the minimum and the maximum of each window.
  - The window is a time span, not a count. What changes?
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Data Structures and Algorithms Introduction
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/code
    accessed: 2026-12-31
coding:
  signature: "windowPeaks(load: int[], k: int) -> int[]"
  todo: "Return the maximum of each window of k consecutive values."
  examples:
    - { args: [[1, 3, -1, -3, 5, 3, 6, 7], 3], expected: [3, 3, 5, 5, 6, 7] }
    - { args: [[4, 2], 1], expected: [4, 2] }
  hidden:
    - { name: "window is everything", args: [[2, 9, 4], 3], expected: [9] }
    - { name: "one reading", args: [[5], 1], expected: [5] }
    - { name: "falling", args: [[9, 7, 5, 3], 2], expected: [9, 7, 5] }
    - { name: "equal readings", args: [[2, 2, 2, 2], 2], expected: [2, 2, 2] }
    - { name: "negative readings", args: [[-4, -2, -8, -1], 2], expected: [-2, -2, -1] }
    - { args: [[1, 3, 1, 2, 0, 5], 3], expected: [3, 3, 2, 5] }
    - { name: "long series", args: [[2, 95, 40, 99, 40, 44, 68, 76, 22, 42, 99, 64, 45, 32, 84, 89, 61, 63, 77, 20, 7, 70, 36, 36, 72, 23, 96, 99, 66, 72, 2, 48, 3, 81, 58, 59, 39, 2, 43, 6, 71, 24, 76, 18, 21, 51, 21, 67, 15, 86, 92, 29, 63, 17, 11, 62, 83, 85, 16, 14, 69, 46, 66, 93, 94, 55, 28, 85, 0, 45, 59, 87, 88, 100, 85, 41, 37, 7, 18, 14, 48, 37, 8, 84, 70, 53, 58, 62, 91, 31, 98, 8, 33, 49, 73, 97, 46, 77, 26, 35, 89, 27, 41, 39, 82, 7, 92, 54, 39, 82, 26, 25, 20, 45, 77, 85, 54, 85, 95, 63, 80, 4, 29, 9, 26, 37, 11, 26, 95, 14, 20, 75, 21, 78, 23, 90, 12, 18, 39, 54, 59, 37, 25, 68, 82, 66, 35, 47, 96, 43, 42, 54, 27, 54, 38, 67, 86, 88, 52, 0, 14, 95, 78, 35, 66, 27, 75, 27, 31, 34, 71, 40, 74, 41, 34, 19, 61, 17, 48, 27, 78, 1, 43, 98, 38, 73, 3, 44, 86, 35, 48, 63, 57, 38, 60, 70, 74, 60, 38, 77, 82, 53, 76, 35, 26, 16, 89, 88, 78, 3, 95, 82, 59, 25, 11, 81, 13, 84, 92, 98, 68, 59, 34, 69, 23, 35, 80, 71, 22, 60, 27, 59, 64, 11, 1, 93, 56, 39, 39, 21, 9, 37, 5, 90, 30, 51, 30, 7, 86, 57, 49, 10, 47, 46, 82, 21, 64, 20, 81, 42, 99, 13, 39, 15, 67, 86, 93, 17, 69, 100, 9, 100, 49, 73, 53, 1, 74, 12, 33, 84, 27, 98, 26, 37, 6, 83, 60, 94, 54, 98, 73, 86, 61, 30, 35, 96, 96, 93, 11, 52, 71, 82, 62, 80, 56, 47, 95, 40, 59, 25, 65, 88, 72, 70, 41, 15, 23, 88, 41, 2, 93, 38, 93, 64, 87, 81, 55, 39, 48, 25, 26, 24, 66, 87, 77, 20, 3, 39, 29, 83, 53, 2, 25, 11, 82, 70, 75, 100, 64, 46, 88, 56, 90, 79, 73, 85, 2, 92, 14, 45, 78, 95, 19, 2, 20, 50, 81, 17, 68, 98, 21, 54, 0, 24, 85, 56, 56, 55, 39, 7, 68, 92, 97, 73, 49, 63, 58, 73, 81, 94, 80, 24, 62, 54, 83, 44, 79, 39, 6, 77, 35, 25, 63, 37, 15, 21, 62, 4, 14, 52, 62, 82, 86, 9, 14, 76, 13, 29, 26, 21, 94, 17, 7, 58, 23, 54, 0, 98, 80, 3, 58, 73, 1, 14, 32, 68, 45, 17, 86, 94, 65, 78, 72, 73, 22, 97, 97, 86, 76, 23, 78, 68, 44, 45, 35, 96, 23, 96, 42, 23, 37, 78, 75, 10, 88, 67, 54, 94, 30, 9, 87, 12, 33, 74, 8, 69, 4, 31, 39, 98, 26, 10, 69, 49, 68, 49, 62, 61, 22, 59, 15, 15, 85, 41, 57, 70, 98, 45, 88, 33], 40], expected: [99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 94, 94, 94, 94, 94, 94, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 97, 97, 97, 97, 97, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 96, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 93, 99, 99, 99, 99, 99, 99, 99, 99, 99, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 96, 96, 96, 96, 96, 96, 96, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 93, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 97, 97, 97, 97, 97, 97, 97, 97, 97, 97, 97, 97, 97, 94, 94, 94, 94, 94, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 97, 97, 97, 97, 97, 97, 97, 97, 97, 97, 97, 97, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98] }
  constraints:
    - "1 ≤ k ≤ len(load) ≤ 10⁵"
    - "-10⁴ ≤ load[i] ≤ 10⁴"
  hints:
    - "When a new high reading arrives, can any older, smaller reading still be the maximum of a later window?"
    - "Keep a deque of indexes whose values decrease. The front is the current maximum; remove it when it leaves the window."
    - "dq = deque(); for i, x in enumerate(load): while dq and load[dq[-1]] <= x: dq.pop(); dq.append(i); if dq[0] <= i - k: dq.popleft(); if i >= k - 1: out.append(load[dq[0]])"
  complexity: { time: "O(n)", space: "O(k)" }
---
A monitor records server load once a second. For every window of k consecutive readings, from left to right, return the highest reading in it.

```
load = [1, 3, -1, -3, 5, 3, 6, 7]
k    = 3
->  [3, 3, 5, 5, 6, 7]

load = [4, 2]
k    = 1
->  [4, 2]
```
