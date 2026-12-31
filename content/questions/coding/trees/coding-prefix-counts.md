---
id: coding-prefix-counts
title: How many words start with each prefix
category: coding
subcategory: trees
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [trie, strings]
why_asked: "The trie in its simplest useful form: count words passing through each node, then answer prefix queries in O(length)."
signals:
  - Builds a trie with a count at each node
  - Answers each query by walking its characters
  - Returns 0 when the walk falls off the trie
  - Compares with sorting and binary search
pitfalls:
  - Scans every word for every query, O(n · q · L)
  - Counts a word once per prefix incorrectly when words repeat
follow_ups:
  - Support deleting words.
  - Return the words, not the counts, in alphabetical order.
references:
  - title: Get that job at Google
    author: Steve Yegge
    year: 2008
    url: https://steve-yegge.blogspot.com/2008/03/get-that-job-at-google.html
    accessed: 2026-12-31
  - title: Trie
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Trie
    accessed: 2026-12-31
coding:
  signature: "prefixCounts(words: string[], prefixes: string[]) -> int[]"
  todo: "Return, for each prefix, how many words start with it."
  examples:
    - { args: [["apple", "app", "apt", "bat"], ["ap", "app", "b", "c"]], expected: [3, 2, 1, 0] }
    - { args: [["a", "a"], ["a"]], expected: [2] }
  hidden:
    - { name: "empty prefix matches all", args: [["x", "y"], [""]], expected: [2] }
    - { name: "prefix longer than words", args: [["ab"], ["abc"]], expected: [0] }
    - { name: "no words", args: [[], ["a"]], expected: [0] }
    - { name: "whole word", args: [["deploy", "depot"], ["deploy", "dep"]], expected: [1, 2] }
    - { name: "repeated words", args: [["cat", "cat", "cater"], ["cat", "cate"]], expected: [3, 1] }
    - { name: "many words", args: [["cat", "cater", "deploy", "app", "cater", "cater", "apt", "apple", "deploy", "app", "dept", "cat", "apt", "bat", "apply", "app", "bat", "dept", "dept", "cater", "bat", "deploy", "cat", "apple", "apt", "apt", "bat", "cat", "apple", "dept", "cater", "cat", "app", "apply", "deploy", "dept", "cater", "bat", "cater", "dept", "app", "bat", "cater", "cat", "batch", "bath", "batch", "apple", "bath", "cater", "deploy", "deploy", "cater", "batch", "deploy", "depot", "bat", "cater", "batch", "dept", "app", "app", "app", "apple", "depot", "bat", "batch", "app", "app", "app", "cater", "apply", "bath", "deploy", "apply", "deploy", "bat", "apt", "apply", "bat", "app", "bath", "dept", "bat", "batch", "depot", "deploy", "batch", "bat", "apply", "apple", "bath", "bat", "dept", "dept", "bat", "bat", "cater", "bath", "bat", "deploy", "batch", "deploy", "cater", "apt", "dept", "batch", "apt", "bath", "cater", "deploy", "app", "cat", "depot", "app", "deploy", "app", "batch", "apply", "cater", "apt", "app", "app", "apt", "apple", "apple", "bat", "apply", "apple", "apple", "apple", "depot", "cater", "apply", "apt", "apple", "bath", "app", "cat", "apply", "bat", "dept", "apt", "deploy", "bath", "cat", "apt", "dept", "deploy", "apt", "deploy", "batch", "apply", "bath", "apply", "dept", "batch", "bath", "app", "apt", "apt", "app", "bat", "depot", "deploy", "bath", "apply", "depot", "bath", "bat", "apt", "cater", "cater", "batch", "apt", "dept", "apt", "bat", "apple", "dept", "apt", "deploy", "dept", "cat", "apt", "cat", "deploy", "apply", "bat", "apple", "bath", "apply", "apple", "apple", "cat", "bat", "bat", "batch", "apt", "deploy", "apple", "depot", "dept", "bath", "dept", "apple", "deploy", "bath", "dept", "bat", "cater", "batch", "deploy", "cater", "apt", "bat", "apple", "cater", "deploy", "batch", "deploy", "cat", "deploy", "apple", "cat", "apply", "app", "deploy", "apt", "bath", "bat", "cat", "cat", "dept", "dept", "bat", "batch", "apple", "bath", "bath", "batch", "dept", "bat", "dept", "app", "bath", "apply", "deploy", "cater", "apt", "cater", "deploy", "bath", "dept", "bat", "apt", "cat", "batch", "bath", "apple", "depot", "deploy", "app", "apt", "dept", "cat", "bat", "apt", "bat", "cat", "deploy", "app", "apt", "bat", "bat", "cater", "deploy", "bat", "apt", "cater", "batch", "apply", "apply", "bat", "bath", "app", "cat", "bat", "bath", "cater", "bat", "apt", "cat", "apple", "cat", "apple", "apply", "bath", "apt", "deploy", "apt", "bath", "bath", "app", "bath", "apple", "apt", "apt", "depot", "cat", "apple", "bat", "app", "cat", "cat", "apt", "apply", "batch", "deploy", "deploy", "deploy", "bath", "dept", "apple", "bat", "dept", "app", "apply", "app", "batch", "depot", "apply", "dept", "batch", "bath", "cater", "bat", "cat", "cat", "deploy", "batch", "dept", "batch", "bath", "app", "cat", "dept", "bat", "depot", "dept", "cater", "deploy", "cater", "cat", "depot", "batch", "apple", "apply", "deploy", "depot", "app", "apt", "apple", "apple", "batch", "apple", "dept", "app", "apple", "apt", "cat", "deploy", "apple", "apply", "deploy", "batch", "apple", "dept", "cater", "bat", "bath", "bat", "cater", "cat", "depot", "dept", "app", "bath", "deploy", "bath", "apply", "bat", "batch", "cater", "cater", "bath", "apply", "cat", "deploy", "cater", "app", "bat", "apt", "deploy", "apple", "app", "app", "apt", "apply", "cat", "dept", "bath", "dept", "cat", "bat", "cater", "app", "bat", "deploy", "app", "apt", "batch", "deploy", "deploy", "cat", "batch", "batch", "apple", "cater", "deploy", "dept", "batch", "cat", "dept", "bat", "bat", "apple", "cater", "apply", "apt", "app", "cat", "apple", "cater", "cat", "batch", "apple", "apt", "apt", "depot", "app", "bath", "dept", "apt", "cater", "apt", "app", "bath", "batch", "deploy", "apply", "app", "batch", "app", "batch", "apple", "batch", "apt", "bath", "apple", "depot", "cat", "batch", "cater", "depot", "app", "bat", "apply", "cat", "cat", "cater", "bath", "apple", "depot", "bat", "apt", "batch", "dept", "cater", "cater", "apple", "apt", "cat", "apt", "app", "depot", "cater", "bath", "apply", "apple"], ["ap", "ba", "bat", "c", "dep", "depl", "z"]], expected: [170, 133, 133, 87, 110, 49, 0] }
  constraints:
    - "0 ≤ len(words) ≤ 10⁴"
    - "0 ≤ len(prefixes) ≤ 10⁴"
    - "Lowercase letters; each word and prefix at most 50 characters"
  hints:
    - "If many words share a prefix, could you store that shared part once?"
    - "Build a trie; at each node store how many words pass through it. A query walks down its characters and reads the count."
    - "root = {}; for w in words: node = root; node[\"#\"] += 1; for c in w: node = node.setdefault(c, {\"#\": 0}); node[\"#\"] += 1; for p: walk; answer node[\"#\"] or 0 if it falls off"
  complexity: { time: "O(total characters)", space: "O(total characters of the words)" }
---
A search box keeps a list of known words (repeats count). For each query prefix, return how many words start with it.

```
words    = ["apple", "app", "apt", "bat"]
prefixes = ["ap", "app", "b", "c"]
->  [3, 2, 1, 0]

words    = ["a", "a"]
prefixes = ["a"]
->  [2]
```
