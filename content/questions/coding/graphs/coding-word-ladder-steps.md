---
id: coding-word-ladder-steps
title: Fewest one-letter changes between two words
category: coding
subcategory: graphs
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [graph, bfs, strings]
why_asked: "BFS over an implicit graph: the nodes are words and the edges are never stored, so building neighbors efficiently is the test."
signals:
  - Uses BFS because every step costs the same
  - Generates neighbors with wildcard patterns or by changing each letter
  - Counts words in the ladder as stated, and returns 0 when unreachable
  - States O(N · L²) or similar
pitfalls:
  - Compares every pair of words, O(N² · L)
  - Uses DFS and finds a long path
  - Forgets that the goal must be in the word list
follow_ups:
  - Return every shortest ladder.
  - Search from both ends at once. How much faster is it?
references:
  - title: Breadth-first search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Breadth-first_search
    accessed: 2026-12-31
  - title: The Algorithm Design Manual, 3rd edition
    author: Steven S. Skiena
    publisher: Springer
    year: 2020
coding:
  signature: "ladderLength(first: string, goal: string, words: string[]) -> int"
  todo: "Return the number of words in the shortest ladder, or 0."
  examples:
    - { args: ["hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"]], expected: 5 }
    - { args: ["hit", "cog", ["hot", "dot", "dog", "lot", "log"]], expected: 0 }
  hidden:
    - { name: "one step", args: ["ab", "cb", ["cb"]], expected: 2 }
    - { name: "goal missing", args: ["ab", "cd", ["ad", "cb"]], expected: 0 }
    - { name: "first not in the list", args: ["aa", "bb", ["ab", "bb"]], expected: 3 }
    - { name: "first equals goal", args: ["abc", "abc", ["abc"]], expected: 1 }
    - { name: "longer words", args: ["cold", "warm", ["cold", "cord", "card", "ward", "warm", "word", "worm", "wore", "core", "bore", "bare", "barm", "corm", "form", "farm", "harm", "hard", "herd", "here", "hire"]], expected: 5 }
    - { name: "detour needed", args: ["hard", "harm", ["herd", "here", "hire", "harm"]], expected: 2 }
    - { name: "large list", args: ["aaaa", "zzzz", ["zzaa", "zzzz", "azaa", "zaza", "zzaz", "zaaa", "aaaz", "azaz", "zaaz", "zazz", "azzz", "zzza", "azza", "aaza", "aaaa"]], expected: 5 }
  constraints:
    - "1 ≤ word length ≤ 10"
    - "1 ≤ len(words) ≤ 5000"
    - "Lowercase letters"
  hints:
    - "Imagine a graph whose nodes are words and whose edges join words one letter apart. What search finds the fewest steps?"
    - "BFS from the first word. To find neighbors fast, try changing each position to every letter and keep the results that are in the word set."
    - "word_set = set(words); queue = deque([(first, 1)]); seen = {first}; while queue: w, d = popleft(); if w == goal: return d; for i in range(L): for ch in letters: nxt = w[:i] + ch + w[i+1:]; if nxt in word_set and nxt not in seen: seen.add(nxt); queue.append((nxt, d + 1)); return 0"
    - "Searching from both ends at once and always expanding the smaller frontier cuts the work a lot."
  complexity: { time: "O(N · L · 26)", space: "O(N · L)" }
---
A ladder goes from one word to another by changing one letter at a time; every word after the first must be in the word list. Return the number of words in the shortest ladder from first to goal (counting both ends), or 0 if there is none. All words have the same length.

```
first = "hit"
goal  = "cog"
words = ["hot", "dot", "dog", "lot", "log", "cog"]
->  5

first = "hit"
goal  = "cog"
words = ["hot", "dot", "dog", "lot", "log"]
->  0
```
