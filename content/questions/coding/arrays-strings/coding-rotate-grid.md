---
id: coding-rotate-grid
title: Rotate a square image
category: coding
subcategory: arrays-strings
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [matrix, arrays]
why_asked: "Index arithmetic under pressure: interviewers watch for a clear mapping from old to new positions and tests on small grids."
signals:
  - "States the mapping: new[j][n - 1 - i] = old[i][j]"
  - "Knows the in-place version: transpose, then reverse each row"
  - Tests on 1×1 and 2×2 grids
  - States O(n²) time
pitfalls:
  - Swaps cells in place in an order that overwrites values still needed
  - Rotates counter-clockwise by mixing up rows and columns
follow_ups:
  - Rotate in place with O(1) extra space.
  - Rotate a rectangular grid.
  - Rotate by 180 or 270 degrees.
references:
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "rotateGrid(grid: int[][]) -> int[][]"
  todo: "Return the grid turned 90 degrees clockwise."
  examples:
    - { args: [[[1, 2], [3, 4]]], expected: [[3, 1], [4, 2]] }
    - { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [[7, 4, 1], [8, 5, 2], [9, 6, 3]] }
  hidden:
    - { name: "one pixel", args: [[[5]]], expected: [[5]] }
    - { args: [[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]]], expected: [[13, 9, 5, 1], [14, 10, 6, 2], [15, 11, 7, 3], [16, 12, 8, 4]] }
    - { name: "equal values", args: [[[0, 0], [0, 0]]], expected: [[0, 0], [0, 0]] }
    - { name: "negative values", args: [[[-1, -2], [-3, -4]]], expected: [[-3, -1], [-4, -2]] }
    - { args: [[[7, 0, 5, 5, 8], [3, 9, 8, 0, 7], [0, 4, 1, 7, 6], [6, 8, 2, 8, 2], [1, 0, 3, 6, 5]]], expected: [[1, 6, 0, 3, 7], [0, 8, 4, 9, 0], [3, 2, 1, 8, 5], [6, 8, 7, 0, 5], [5, 2, 6, 7, 8]] }
    - { args: [[[214, 205, 205, 24, 165, 99], [136, 244, 217, 233, 60, 202], [230, 133, 145, 20, 87, 248], [65, 53, 203, 164, 49, 5], [182, 110, 174, 239, 216, 104], [179, 153, 194, 155, 181, 253]]], expected: [[179, 182, 65, 230, 136, 214], [153, 110, 53, 133, 244, 205], [194, 174, 203, 145, 217, 205], [155, 239, 164, 20, 233, 24], [181, 216, 49, 87, 60, 165], [253, 104, 5, 248, 202, 99]] }
  constraints:
    - "1 ≤ n ≤ 100"
    - "The grid is n × n"
  hints:
    - "Rotate a 3×3 grid on paper. Where does the value at row i, column j end up?"
    - "Row i of the old grid becomes column n - 1 - i of the new one. Alternatively: transpose, then reverse each row."
    - "n = len(grid); return [[grid[n - 1 - i][j] for i in range(n)] for j in range(n)]"
  complexity: { time: "O(n²)", space: "O(n²) for a new grid, O(1) in place" }
---
An image is a square grid of pixel values. Return it rotated 90 degrees clockwise.

```
grid = [[1, 2], [3, 4]]
->  [[3, 1], [4, 2]]

grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
->  [[7, 4, 1], [8, 5, 2], [9, 6, 3]]
```
