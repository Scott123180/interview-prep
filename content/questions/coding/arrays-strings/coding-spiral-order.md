---
id: coding-spiral-order
title: Read a grid in a spiral
category: coding
subcategory: arrays-strings
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [matrix, simulation]
why_asked: "A simulation problem with no trick: it shows whether you can keep boundaries straight and test thin grids."
signals:
  - Keeps four boundaries (top, bottom, left, right) and shrinks them after each side
  - Handles single-row and single-column grids without duplicates
  - Visits each cell once, O(m · n)
  - Traces a 3×4 example before coding
pitfalls:
  - Reads the middle row or column twice in thin grids
  - Loops forever because a boundary is not updated
follow_ups:
  - Fill an n × n grid with 1 to n² in spiral order.
  - Read the spiral from the center outwards.
references:
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
coding:
  signature: "spiralOrder(grid: int[][]) -> int[]"
  todo: "Return the values in clockwise spiral order from the top-left corner."
  examples:
    - { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [1, 2, 3, 6, 9, 8, 7, 4, 5] }
    - { args: [[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]], expected: [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7] }
  hidden:
    - { name: "one tile", args: [[[9]]], expected: [9] }
    - { name: "one row", args: [[[1, 2, 3]]], expected: [1, 2, 3] }
    - { name: "one column", args: [[[1], [2], [3]]], expected: [1, 2, 3] }
    - { name: "two by two", args: [[[1, 2], [3, 4]]], expected: [1, 2, 4, 3] }
    - { name: "tall grid", args: [[[1, 2], [3, 4], [5, 6], [7, 8]]], expected: [1, 2, 4, 6, 8, 7, 5, 3] }
    - { args: [[[0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19]]], expected: [0, 1, 2, 3, 4, 9, 14, 19, 18, 17, 16, 15, 10, 5, 6, 7, 8, 13, 12, 11] }
  constraints:
    - "1 ≤ rows, columns ≤ 100"
  hints:
    - "Think of peeling the grid like an onion: top row, right column, bottom row, left column, then repeat inside."
    - "Keep top, bottom, left and right bounds. After reading each side, move that bound inward, and check the bounds before reading the bottom row and left column."
    - "while top <= bottom and left <= right: read top row; top += 1; read right column; right -= 1; if top <= bottom: read bottom row reversed; bottom -= 1; if left <= right: read left column upward; left += 1"
  complexity: { time: "O(m · n)", space: "O(1) besides the output" }
---
A display shows a grid of tiles and animates them clockwise in a spiral, starting at the top-left corner and moving right. Return the values in that order.

```
grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
->  [1, 2, 3, 6, 9, 8, 7, 4, 5]

grid = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]
->  [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]
```
