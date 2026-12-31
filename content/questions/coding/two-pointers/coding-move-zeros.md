---
id: coding-move-zeros
title: Move empty slots to the end
category: coding
subcategory: two-pointers
tracks: [ic]
levels: [senior, staff]
difficulty: easy
tags: [two-pointers, in-place]
why_asked: Checks the read-pointer and write-pointer pattern for stable in-place compaction.
signals:
  - Keeps a write index and copies each non-zero value forward
  - Fills the rest with zeros, keeping the order of the others
  - One pass, O(1) extra space
  - Tests all zeros and no zeros
pitfalls:
  - Swaps in a way that changes the order of the non-zero values
  - Removes zeros from the middle of a list repeatedly, O(n²)
follow_ups:
  - Minimize the number of writes.
  - Move every value equal to a given one to the end instead.
references:
  - title: Data Structures and Algorithms Introduction
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/code
    accessed: 2026-12-31
coding:
  signature: "moveZeros(slots: int[]) -> int[]"
  todo: "Return the slots with every 0 moved to the end, others in their original order."
  examples:
    - { args: [[0, 1, 0, 3, 12]], expected: [1, 3, 12, 0, 0] }
    - { args: [[0]], expected: [0] }
  hidden:
    - { name: "no zeros", args: [[1, 2, 3]], expected: [1, 2, 3] }
    - { name: "all zeros", args: [[0, 0, 0]], expected: [0, 0, 0] }
    - { name: "zeros at the end already", args: [[4, 0, 0]], expected: [4, 0, 0] }
    - { name: "negative values", args: [[0, -1, 0, -2]], expected: [-1, -2, 0, 0] }
    - { args: [[2, 0, 0, 1, 0, 3]], expected: [2, 1, 3, 0, 0, 0] }
    - { name: "long list", args: [[1, 1, 0, 2, 0, 1, 2, 0, 0, 2, 0, 3, 1, 0, 3, 0, 0, 0, 3, 0, 1, 0, 1, 3, 3, 0, 2, 0, 0, 0, 2, 1, 0, 0, 3, 0, 3, 0, 0, 2, 2, 2, 2, 3, 3, 1, 2, 1, 3, 2, 1, 0, 0, 3, 0, 0, 1, 2, 2, 1, 1, 0, 0, 0, 0, 0, 0, 3, 2, 0, 3, 3, 0, 1, 0, 0, 0, 1, 1, 1, 0, 2, 3, 0, 0, 1, 1, 0, 0, 0, 3, 0, 2, 1, 3, 1, 0, 0, 0, 2]], expected: [1, 1, 2, 1, 2, 2, 3, 1, 3, 3, 1, 1, 3, 3, 2, 2, 1, 3, 3, 2, 2, 2, 2, 3, 3, 1, 2, 1, 3, 2, 1, 3, 1, 2, 2, 1, 1, 3, 2, 3, 3, 1, 1, 1, 1, 2, 3, 1, 1, 3, 2, 1, 3, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }
  constraints:
    - "1 ≤ len(slots) ≤ 10⁴"
  hints:
    - "Think of a writer that only writes non-zero values, and a reader that visits every value."
    - "Keep w = 0. For each value, if it is not zero, write it at w and increase w. Then set positions w..n-1 to 0."
    - "w = 0; for x in slots: if x: slots[w] = x; w += 1; for i in range(w, n): slots[i] = 0; return slots"
  complexity: { time: "O(n)", space: "O(1)" }
---
A memory page is a list of slots, where 0 means empty. Compact it: keep the non-zero values in their order at the front and move every 0 to the end. Return the list.

```
slots = [0, 1, 0, 3, 12]
->  [1, 3, 12, 0, 0]

slots = [0]
->  [0]
```
