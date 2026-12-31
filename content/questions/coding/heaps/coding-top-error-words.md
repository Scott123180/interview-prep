---
id: coding-top-error-words
title: Most frequent words in error logs
category: coding
subcategory: heaps
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [heap, hashing, top-k]
why_asked: "A practical top-k with a tie-break rule: count with a map, then select with a heap or a sort, and get the ordering right."
signals:
  - Counts with a hash map
  - Selects k with a heap keyed by (-count, word), or sorts with the same key
  - Applies the tie-break (alphabetical) exactly
  - States O(n + m log k) for m distinct words
pitfalls:
  - Breaks ties in the wrong order
  - Sorts all distinct words when k is small, without noting the cost
  - Returns counts instead of words
follow_ups:
  - The log is a stream too big for memory. What do you keep?
  - Use bucket sort for O(n).
references:
  - title: Tech Interview Handbook
    author: Yangshun Tay
    publisher: GitHub
    url: https://github.com/yangshun/tech-interview-handbook
    accessed: 2026-12-31
  - title: Heap (data structure)
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Heap_(data_structure)
    accessed: 2026-12-31
coding:
  signature: "topWords(words: string[], k: int) -> string[]"
  todo: "Return the k most frequent words, by count (high first) then alphabetically."
  examples:
    - { args: [["retry", "timeout", "retry", "db", "timeout", "retry"], 2], expected: ["retry", "timeout"] }
    - { args: [["b", "a", "c", "b", "a"], 2], expected: ["a", "b"] }
  hidden:
    - { name: "k is 1", args: [["x"], 1], expected: ["x"] }
    - { name: "all tied", args: [["d", "c", "b", "a"], 3], expected: ["a", "b", "c"] }
    - { name: "all distinct words", args: [["zeta", "alpha", "beta"], 3], expected: ["alpha", "beta", "zeta"] }
    - { args: [["log", "log", "api", "api", "db"], 3], expected: ["api", "log", "db"] }
    - { name: "repeated word wins", args: [["cache", "auth", "cache", "queue"], 1], expected: ["cache"] }
    - { name: "long log", args: [["retry", "timeout", "deploy", "deploy", "queue", "timeout", "queue", "deploy", "db", "db", "log", "cache", "log", "log", "timeout", "queue", "timeout", "deploy", "deploy", "db", "retry", "cache", "db", "retry", "log", "deploy", "api", "db", "db", "retry", "auth", "queue", "timeout", "shard", "deploy", "retry", "retry", "cache", "retry", "cache", "deploy", "api", "cache", "cache", "auth", "cache", "retry", "api", "auth", "shard", "api", "retry", "auth", "retry", "api", "timeout", "log", "shard", "auth", "queue", "timeout", "shard", "auth", "api", "log", "queue", "db", "shard", "timeout", "deploy", "api", "auth", "timeout", "auth", "auth", "api", "auth", "deploy", "cache", "api", "api", "deploy", "api", "timeout", "db", "cache", "queue", "deploy", "queue", "shard", "auth", "retry", "log", "api", "auth", "timeout", "queue", "auth", "shard", "api", "timeout", "queue", "cache", "queue", "timeout", "timeout", "deploy", "shard", "log", "cache", "deploy", "queue", "shard", "deploy", "shard", "queue", "db", "deploy", "auth", "retry", "db", "cache", "auth", "deploy", "auth", "auth", "auth", "db", "deploy", "auth", "api", "timeout", "timeout", "auth", "cache", "auth", "api", "log", "cache", "timeout", "timeout", "cache", "log", "queue", "deploy", "queue", "cache", "queue", "queue", "api", "shard", "db", "cache", "log", "deploy", "deploy", "db", "deploy", "log", "api", "deploy", "retry", "api", "deploy", "api", "cache", "shard", "auth", "api", "queue", "cache", "log", "cache", "auth", "queue", "db", "auth", "api", "log", "cache", "queue", "timeout", "api", "retry", "queue", "api", "retry", "deploy", "retry", "deploy", "deploy", "log", "db", "auth", "timeout", "timeout", "retry", "retry", "deploy", "auth", "cache", "auth", "cache", "queue", "auth", "auth", "cache", "timeout", "api", "retry", "retry", "api", "db", "auth", "db", "queue", "db", "auth", "retry", "api", "log", "log", "db", "auth", "queue", "shard", "deploy", "log", "shard", "log", "shard", "cache", "retry", "deploy", "shard", "retry", "auth", "retry", "log", "auth", "retry", "log", "shard", "timeout", "log", "deploy", "deploy", "auth", "shard", "timeout", "log", "shard", "log", "api", "shard", "db", "retry", "queue", "deploy", "deploy", "auth", "deploy", "retry", "log", "log", "log", "auth", "deploy", "shard", "retry", "cache", "retry", "log", "retry", "log", "queue", "api", "db", "queue", "retry", "db", "retry", "db", "db", "auth", "deploy", "auth", "shard", "deploy", "queue", "retry", "retry", "deploy", "retry", "deploy", "log", "auth", "db", "api", "shard", "db", "db", "shard", "shard", "log", "deploy", "cache", "api", "cache", "timeout", "log", "api", "api", "log", "deploy", "shard", "cache", "log", "timeout", "api", "queue", "deploy", "timeout", "cache", "timeout", "queue", "auth", "auth", "retry", "api", "shard", "shard", "log", "retry", "shard", "deploy", "timeout", "api", "deploy", "queue", "retry", "api", "shard", "db", "retry", "deploy", "shard", "shard", "api", "timeout", "auth", "timeout", "shard", "shard", "api", "cache", "cache", "retry", "deploy", "api", "api", "deploy", "api", "cache", "deploy", "queue", "timeout", "auth", "timeout", "api", "auth", "api", "auth", "timeout", "cache", "deploy", "cache", "timeout", "deploy", "auth", "retry", "auth", "timeout", "db", "db", "auth", "log", "deploy", "cache", "shard", "cache", "timeout", "auth", "shard", "queue", "shard", "api", "deploy", "log", "timeout"], 4], expected: ["deploy", "auth", "api", "retry"] }
  constraints:
    - "1 ≤ len(words) ≤ 10⁵"
    - "1 ≤ k ≤ number of distinct words"
  hints:
    - "First, how often does each word appear? Then, how do you pick the k best without sorting everything?"
    - "Count with a map. Order by (-count, word): a heap of size k, or a sort when k is close to the number of words."
    - "count = Counter(words); return [w for _, w in heapq.nsmallest(k, ((-c, w) for w, c in count.items()))]"
  complexity: { time: "O(n + m log k) for m distinct words", space: "O(m)" }
---
Given the words extracted from error logs and k, return the k most frequent words, most frequent first; words with the same count come in alphabetical order. There are at least k distinct words.

```
words = ["retry", "timeout", "retry", "db", "timeout", "retry"]
k     = 2
->  ["retry", "timeout"]

words = ["b", "a", "c", "b", "a"]
k     = 2
->  ["a", "b"]
```
