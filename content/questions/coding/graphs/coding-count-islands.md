---
id: coding-count-islands
title: Count the islands on a map
category: coding
subcategory: graphs
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [graph, bfs, dfs, grid]
why_asked: "The most common graph question: it checks that you see a grid as a graph and can flood-fill without revisiting cells."
signals:
  - Treats the grid as a graph with four neighbors per cell
  - Starts a BFS or DFS from each unvisited land cell and counts the starts
  - Marks cells visited when they are queued
  - O(rows · cols)
pitfalls:
  - Recurses so deeply that large grids overflow the stack
  - Counts diagonal neighbors
  - Marks cells visited too late and queues them twice
follow_ups:
  - Return the size of the largest island.
  - Land is added one cell at a time. Report the count after each addition.
references:
  - title: Get that job at Google
    author: Steve Yegge
    year: 2008
    url: https://steve-yegge.blogspot.com/2008/03/get-that-job-at-google.html
    accessed: 2026-12-31
  - title: Flood fill
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Flood_fill
    accessed: 2026-12-31
  - title: Breadth-first search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Breadth-first_search
    accessed: 2026-12-31
coding:
  signature: "countIslands(grid: string[]) -> int"
  todo: "Return the number of islands (groups of 1s joined up, down, left or right)."
  examples:
    - { args: [["11000", "11000", "00100", "00011"]], expected: 3 }
    - { args: [["111", "010", "111"]], expected: 1 }
  hidden:
    - { name: "all water", args: [["000", "000"]], expected: 0 }
    - { name: "all land", args: [["11", "11"]], expected: 1 }
    - { name: "one cell", args: [["1"]], expected: 1 }
    - { name: "diagonals do not join", args: [["101", "010", "101"]], expected: 5 }
    - { name: "one row", args: [["1011011"]], expected: 3 }
    - { name: "large map", args: [["000100000010010011000101010011", "011000011011001000001001101000", "100001100011001000010000010000", "000111110100010100100111111000", "111111011000101010011000110000", "011100001101110000111000111001", "010001001000010100111000110000", "001011100101110100000101000000", "100110000001010111111000110010", "000010110001000000100001101101", "101000100010011010100001111101", "101110110000011111100010101010", "000001000000010101101110100011", "111110111011010000100000000111", "100101000101010110001110010110", "001110010001001110001111001101", "100100100010000101000010110101", "011000010010110101101110001100", "101100001001011011011101110111", "111010100001100111001000100000", "000010010101101111001001100100", "001101100000010110001101101001", "100000111100000111000011001101", "110010001100100101110110111101", "110001000001000011001111010110", "000010000111011110011101001011", "010000110101001111111101011001", "111010000100010101101110010010", "010100000001010010011000011010", "000100000100001100111000011000"]], expected: 90 }
  constraints:
    - "1 ≤ rows, cols ≤ 300"
    - "Cells are '0' or '1'"
  hints:
    - "Think of every land cell as a node joined to its land neighbors. What does one island correspond to?"
    - "Scan every cell. When you find land not yet visited, count an island and visit everything reachable from it with BFS or DFS."
    - "count = 0; seen = set(); for each cell (r, c) of land not in seen: count += 1; queue = [(r, c)]; seen.add((r, c)); while queue: pop a cell; for its 4 neighbors that are land and not seen: seen.add; push; return count"
  complexity: { time: "O(rows · cols)", space: "O(rows · cols)" }
---
A map is given as rows of '1' (land) and '0' (water). An island is a group of land cells joined horizontally or vertically. Return the number of islands.

```
grid = ["11000", "11000", "00100", "00011"]
->  3

grid = ["111", "010", "111"]
->  1
```
