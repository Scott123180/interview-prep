---
id: coding-next-generation
title: Next step of a cell grid
category: coding
subcategory: arrays-strings
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [matrix, simulation]
why_asked: A clear simulation that tests neighbor counting, bounds checks and not overwriting state you still need.
signals:
  - Counts the eight neighbors with bounds checks
  - Computes the next grid from the old one, not from cells already updated
  - Knows the in-place trick of encoding old and new state in one value
  - Tests corners and edges
pitfalls:
  - Updates cells in place and lets new values affect neighbors in the same step
  - Wraps around the edges when the statement does not say so
follow_ups:
  - Do it in place with O(1) extra space.
  - The grid is infinite and sparse. How do you store and update it?
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "nextGeneration(grid: int[][]) -> int[][]"
  todo: "Return the grid after one step of the rules."
  examples:
    - { args: [[[0, 1, 0], [0, 1, 0], [0, 1, 0]]], expected: [[0, 0, 0], [1, 1, 1], [0, 0, 0]] }
    - { args: [[[1, 1], [1, 0]]], expected: [[1, 1], [1, 1]] }
  hidden:
    - { name: "one cell", args: [[[1]]], expected: [[0]] }
    - { name: "all empty", args: [[[0, 0], [0, 0]]], expected: [[0, 0], [0, 0]] }
    - { name: "stable block", args: [[[0, 0, 0, 0], [0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0]]], expected: [[0, 0, 0, 0], [0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0]] }
    - { name: "crowded", args: [[[1, 1, 1], [1, 1, 1], [1, 1, 1]]], expected: [[1, 0, 1], [0, 0, 0], [1, 0, 1]] }
    - { name: "one row", args: [[[1, 1, 1, 1]]], expected: [[0, 1, 1, 0]] }
    - { args: [[[0, 1, 0, 0, 0, 0], [1, 1, 1, 0, 1, 1], [0, 0, 0, 1, 0, 0], [1, 0, 1, 1, 1, 1], [1, 1, 1, 0, 1, 0]]], expected: [[1, 1, 1, 0, 0, 0], [1, 1, 1, 1, 1, 0], [1, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]] }
    - { args: [[[0, 1, 0], [0, 0, 1], [1, 1, 1], [0, 0, 0]]], expected: [[0, 0, 0], [1, 0, 1], [0, 1, 1], [0, 1, 0]] }
  constraints:
    - "1 ≤ rows, columns ≤ 50"
    - "Each cell is 0 or 1"
  hints:
    - "Every cell must see the old grid, not the half-updated one. How do you make sure of that?"
    - "Build a new grid. For each cell count live neighbors among the 8 directions that stay inside the grid, then apply the rules."
    - "for r, c: live = sum(grid[r + dr][c + dc] for dr, dc in 8 directions if inside); new[r][c] = 1 if live == 3 or (grid[r][c] and live == 2) else 0"
  complexity: { time: "O(m · n)", space: "O(m · n), or O(1) with state encoding" }
---
A grid of cells is 1 (alive) or 0 (empty). In one step, every cell changes at the same time: a live cell with 2 or 3 live neighbors stays alive, any other live cell dies, and an empty cell with exactly 3 live neighbors comes alive. Neighbors are the 8 surrounding cells; cells outside the grid are empty. Return the grid after one step.

```
grid = [[0, 1, 0], [0, 1, 0], [0, 1, 0]]
->  [[0, 0, 0], [1, 1, 1], [0, 0, 0]]

grid = [[1, 1], [1, 0]]
->  [[1, 1], [1, 1]]
```
