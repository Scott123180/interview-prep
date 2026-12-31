---
id: coding-trace-word-in-grid
title: Trace a word through a letter grid
category: coding
subcategory: backtracking
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [backtracking, dfs, grid]
why_asked: Grid backtracking with an "in use on this path" mark; it checks you restore cells after a dead end.
signals:
  - Starts a DFS from every cell matching the first letter
  - Marks a cell as used on the current path and unmarks it on return
  - Stops as soon as the word is found
  - States O(cells · 3^L)
pitfalls:
  - Uses a global visited set and never clears it
  - Reuses a cell twice in one word
  - Searches all paths after the word is already found
follow_ups:
  - Search for many words at once.
  - Allow diagonal moves.
references:
  - title: Backtracking
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Backtracking
    accessed: 2026-12-31
  - title: Depth-first search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Depth-first_search
    accessed: 2026-12-31
coding:
  signature: "traceWord(grid: string[], word: string) -> bool"
  todo: "Return true if word can be traced through adjacent cells, each used once."
  examples:
    - { args: [["abce", "sfcs", "adee"], "abcced"], expected: true }
    - { args: [["abce", "sfcs", "adee"], "abcb"], expected: false }
  hidden:
    - { name: "one cell match", args: [["a"], "a"], expected: true }
    - { name: "one cell miss", args: [["a"], "b"], expected: false }
    - { name: "needs reuse", args: [["ab"], "aba"], expected: false }
    - { name: "snake", args: [["abc", "fed", "ghi"], "abcdefghi"], expected: true }
    - { name: "longer than the grid", args: [["ab", "cd"], "abdca"], expected: false }
    - { name: "backtrack needed", args: [["aaa", "aab"], "aaaaab"], expected: true }
    - { name: "large grid miss", args: [["aaaaaa", "aaaaaa", "aaaaaa", "aaaaaa", "aaaaaa", "aaaaaa"], "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaab"], expected: false }
  constraints:
    - "1 ≤ rows, cols ≤ 6"
    - "1 ≤ len(word) ≤ 36"
  hints:
    - "From a matching cell, the next letter must be in one of four neighbors. What do you do when a branch fails?"
    - "Run DFS from each cell: match the current letter, mark the cell used, try the four neighbors for the next letter, then unmark the cell."
    - "def dfs(r, c, i): if grid[r][c] != word[i] or used: return False; if i == len(word) - 1: return True; mark; ok = any(dfs(nr, nc, i + 1) for neighbors in range); unmark; return ok"
    - "Prune first: if the word has more of some letter than the grid, answer false at once."
  complexity: { time: "O(cells · 3^L)", space: "O(L)" }
---
Given a letter grid as rows of equal length and a word, return whether the word can be traced by moving between horizontally or vertically adjacent cells, using each cell at most once.

```
grid = ["abce", "sfcs", "adee"]
word = "abcced"
->  true

grid = ["abce", "sfcs", "adee"]
word = "abcb"
->  false
```
