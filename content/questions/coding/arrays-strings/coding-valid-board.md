---
id: coding-valid-board
title: Check a partly filled number grid
category: coding
subcategory: arrays-strings
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [hashing, matrix, validation]
why_asked: Tests organized bookkeeping with sets and clean index math for the 3×3 boxes.
signals:
  - Keeps a set per row, column and box (or one set of tagged keys)
  - Computes the box as (r // 3) * 3 + c // 3
  - Skips empty cells
  - Checks everything in one pass, O(81)
pitfalls:
  - Tries to solve the puzzle instead of checking the filled cells
  - Gets the box index wrong for the middle boxes
follow_ups:
  - Now solve the puzzle.
  - Generalize to an n² × n² grid.
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Hash table
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Hash_table
    accessed: 2026-12-31
coding:
  signature: "validBoard(rows: string[]) -> bool"
  todo: "Return true if no row, column or 3×3 box repeats a digit."
  examples:
    - { args: [["53..7....", "6..195...", ".98....6.", "8...6...3", "4..8.3..1", "7...2...6", ".6....28.", "...419..5", "....8..79"]], expected: true }
    - { args: [["83..7....", "6..195...", ".98....6.", "8...6...3", "4..8.3..1", "7...2...6", ".6....28.", "...419..5", "....8..79"]], expected: false }
  hidden:
    - { name: "empty grid", args: [[".........", ".........", ".........", ".........", ".........", ".........", ".........", ".........", "........."]], expected: true }
    - { name: "repeat side by side", args: [["11.......", ".........", ".........", ".........", ".........", ".........", ".........", ".........", "........."]], expected: false }
    - { name: "repeat in a column", args: [["1........", ".........", ".........", "1........", ".........", ".........", ".........", ".........", "........."]], expected: false }
    - { name: "repeat in a middle box", args: [[".........", ".........", ".........", "...5.....", "....5....", ".........", ".........", ".........", "........."]], expected: false }
    - { name: "a full valid grid", args: [["534678912", "672195348", "198342567", "859761423", "426853791", "713924856", "961537284", "287419635", "345286179"]], expected: true }
    - { name: "same digit in different rows, columns and boxes", args: [["1........", ".........", ".........", ".........", "....1....", ".........", ".........", ".........", "........."]], expected: true }
    - { name: "repeat in a row", args: [["1...1....", ".........", ".........", ".........", ".........", ".........", ".........", ".........", "........."]], expected: false }
  constraints:
    - "len(rows) = 9"
    - "len(rows[i]) = 9"
    - "Each character is 1-9 or ."
  hints:
    - "What three things can a filled cell conflict with?"
    - "Keep sets for each row, each column and each box. The box of (r, c) is (r // 3) * 3 + c // 3."
    - "seen = set(); for r in 0..8: for c in 0..8: d = rows[r][c]; if d == \".\": continue; keys = [(\"r\", r, d), (\"c\", c, d), (\"b\", r // 3 * 3 + c // 3, d)]; if any(k in seen for k in keys): return False; seen.update(keys); return True"
  complexity: { time: "O(1) for a 9×9 grid (81 cells)", space: "O(1)" }
---
A 9×9 number puzzle is partly filled: each row is a string of 9 characters, a digit 1-9 or "." for empty. Return true if no digit repeats in any row, any column or any of the nine 3×3 boxes. The puzzle does not need to be solvable.

```
rows = ["53..7....", "6..195...", ".98....6.", "8...6...3", "4..8.3..1", "7...2...6", ".6....28.", "...419..5", "....8..79"]
->  true

rows = ["83..7....", "6..195...", ".98....6.", "8...6...3", "4..8.3..1", "7...2...6", ".6....28.", "...419..5", "....8..79"]
->  false
```
