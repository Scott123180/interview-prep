---
id: coding-words-in-letter-grid
title: Find dictionary words in a letter grid
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [trie, backtracking, dfs]
why_asked: "A hard combination of a trie and grid backtracking: the trie prunes paths that cannot become words, which is the whole point."
signals:
  - Builds a trie of the dictionary
  - Runs DFS from each cell, following only trie edges
  - Marks cells as used on the current path and restores them
  - Removes found words or deduplicates, and prunes empty trie branches
pitfalls:
  - Searches each word separately, repeating work
  - Reuses a cell within one word
  - Reports duplicates
follow_ups:
  - Words may bend diagonally too. What changes?
  - The dictionary has a million words. How do you keep memory down?
references:
  - title: The Algorithm Design Manual, 3rd edition
    author: Steven S. Skiena
    publisher: Springer
    year: 2020
  - title: Trie
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Trie
    accessed: 2026-12-31
  - title: Backtracking
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Backtracking
    accessed: 2026-12-31
coding:
  signature: "wordsInGrid(grid: string[], words: string[]) -> string[]"
  todo: "Return the dictionary words that can be traced in the grid, sorted."
  examples:
    - { args: [["oaan", "etae", "ihkr", "iflv"], ["oath", "pea", "eat", "rain"]], expected: ["eat", "oath"] }
    - { args: [["ab", "cd"], ["abcb"]], expected: [] }
  hidden:
    - { name: "one cell", args: [["a"], ["a", "b"]], expected: ["a"] }
    - { name: "reuse not allowed", args: [["aa"], ["aaa", "aa"]], expected: ["aa"] }
    - { name: "duplicate words", args: [["ab"], ["ab", "ab", "ba"]], expected: ["ab", "ba"] }
    - { name: "no words", args: [["xyz"], []], expected: [] }
    - { name: "snake path", args: [["abc", "fed", "ghi"], ["abcdefghi", "adg", "cfi", "beh"]], expected: ["abcdefghi", "beh"] }
    - { args: [["cat", "ora", "tes"], ["cat", "car", "rat", "tar", "oat", "eat", "seat", "rate", "set"]], expected: ["car", "cat", "rat", "set", "tar"] }
  constraints:
    - "1 ≤ rows, columns ≤ 12"
    - "0 ≤ len(words) ≤ 3 · 10⁴"
    - "Each word has 1 to 10 lowercase letters"
  hints:
    - "Searching for each word separately repeats a lot of work. How could you search for all of them at once?"
    - "Put the words in a trie. From each cell, walk the grid and the trie together; stop when the current letters are not a prefix of any word."
    - "def dfs(r, c, node, path): ch = grid[r][c]; if ch not in node or used: return; node = node[ch]; if \"$\" in node: found.add(word); mark used; for neighbors: dfs(...); unmark"
    - "Mark the cell as used before recursing and unmark it after, so each path uses a cell once."
  complexity: { time: "O(cells · 4 · 3^(L - 1)) in the worst case for word length L", space: "O(total letters of the words)" }
---
A letter grid is given as rows of equal-length strings. A word can be traced by moving between horizontally or vertically adjacent cells, using each cell at most once per word. Return the distinct dictionary words that can be traced, in alphabetical order.

```
grid  = ["oaan", "etae", "ihkr", "iflv"]
words = ["oath", "pea", "eat", "rain"]
->  ["eat", "oath"]

grid  = ["ab", "cd"]
words = ["abcb"]
->  []
```
