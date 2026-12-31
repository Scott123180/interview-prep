---
id: coding-largest-clear-square
title: Largest clear square on a site map
category: coding
subcategory: dp
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [dp, grid]
why_asked: A grid DP whose recurrence (min of three neighbors + 1) is short but needs a clear argument.
signals:
  - Defines side[r][c] as the largest square ending at (r, c)
  - Uses 1 + min(up, left, diagonal) for clear cells
  - Returns the area, as asked
  - O(rows · cols)
pitfalls:
  - Checks every square by brute force, O(n⁴)
  - Returns the side instead of the area
follow_ups:
  - Find the largest rectangle instead.
  - Count all clear squares.
references:
  - title: Dynamic programming
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Dynamic_programming
    accessed: 2026-12-31
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "largestSquare(site: string[]) -> int"
  todo: "Return the area of the largest square made only of '1' cells."
  examples:
    - { args: [["10100", "10111", "11111", "10010"]], expected: 4 }
    - { args: [["01", "10"]], expected: 1 }
  hidden:
    - { name: "no clear cells", args: [["0"]], expected: 0 }
    - { name: "one clear cell", args: [["1"]], expected: 1 }
    - { name: "all clear", args: [["111", "111", "111"]], expected: 9 }
    - { name: "a row", args: [["1111"]], expected: 1 }
    - { args: [["0111", "1111", "1111", "0111"]], expected: 9 }
    - { name: "large map", args: [["111111111111111111111101111101", "111110110110111111111111011111", "111101111111111011111111111111", "111111101111111111111111111111", "111101111111111111111111111111", "101111110111111011111111111110", "110110111100011111111110011111", "111011111011111111111110011111", "110111111111111100111111111011", "111111111111111110100101011111", "111101111011111111011111111001", "111110110111111011111111111111", "111111111111111111111111111111", "111011010101011111111011110110", "111111111111111111111111111111", "010011110111111011111101111011", "111101111111111111110011011101", "011111011101111111110111110111", "110101101111111010110111111111", "101011111111110111011111111111", "111111101111010110111100111101", "111101011110111111111101111111", "111111111111101010111111011111", "111111111011101011101111111111", "101011111000111111111101110001", "111111111111111111011111111101", "111111011101011111111111101111", "111111111111111111111110101111", "110111111111111111100101010111", "111110111100111101110111111110"]], expected: 49 }
  constraints:
    - "1 ≤ rows, cols ≤ 300"
  hints:
    - "A big clear square ending at a cell needs clear squares ending just above, left and diagonally. How do their sizes limit it?"
    - "side[r][c] = 1 + min(side above, side left, side diagonal) when the cell is clear, else 0. Keep the largest side."
    - "best = 0; prev = [0] * (cols + 1); for row in site: cur = [0]; for c, ch in enumerate(row): cur.append(1 + min(prev[c], prev[c + 1], cur[c]) if ch == \"1\" else 0); best = max(best, cur[-1]); prev = cur; return best * best"
  complexity: { time: "O(rows · cols)", space: "O(cols)" }
---
A site map has '1' for clear ground and '0' for obstacles. Return the area of the largest square made only of clear cells.

```
site = ["10100", "10111", "11111", "10010"]
->  4

site = ["01", "10"]
->  1
```
