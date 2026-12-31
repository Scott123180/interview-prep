---
id: coding-letter-order-from-dictionary
title: Letter order from a sorted dictionary
category: coding
subcategory: graphs
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [graph, topological-sort, strings]
why_asked: A topological sort where building the graph is the hard part; it tests careful string comparison and the invalid-prefix case.
signals:
  - Compares only adjacent words and takes the first differing letter as an edge
  - Detects the invalid case where a word comes before its own prefix
  - Runs a topological sort and detects cycles
  - Uses a min-heap to give the alphabetically smallest valid order, as asked
pitfalls:
  - Compares all pairs of words
  - Adds edges for letters after the first difference
  - Misses letters that appear but have no edges
follow_ups:
  - Report whether the order is unique.
  - Return every valid order.
references:
  - title: Topological sorting
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Topological_sorting
    accessed: 2026-12-31
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
coding:
  signature: "letterOrder(words: string[]) -> string"
  todo: "Return the letters in an order consistent with the dictionary, or \"\"."
  examples:
    - { args: [["wrt", "wrf", "er", "ett", "rftt"]], expected: "wertf" }
    - { args: [["z", "x"]], expected: "zx" }
  hidden:
    - { name: "contradiction", args: [["z", "x", "z"]], expected: "" }
    - { name: "prefix after longer word", args: [["abc", "ab"]], expected: "" }
    - { name: "one word", args: [["cab"]], expected: "abc" }
    - { name: "no constraints", args: [["b", "b"]], expected: "b" }
    - { name: "free letters go first", args: [["ca", "cb"]], expected: "abc" }
    - { args: [["ba", "bc", "ac", "cab"]], expected: "bac" }
    - { name: "long dictionary", args: [["y", "yy", "yyytq", "yywry", "yywrq", "yqweq", "yqeqy", "yqre", "yw", "ywyye", "yww", "ywrq", "ywrt", "yt", "yty", "ytyrr", "ytey", "ytryr", "yey", "yr", "yrq", "yrt", "yre", "yrete", "q", "qy", "qyqwy", "qyw", "qq", "qqqw", "qqqe", "qqwre", "qw", "qwyq", "qwt", "qt", "qtq", "qtw", "qtwt", "qtwe", "qte", "qe", "qeq", "qew", "qeee", "qert", "qr", "qrr", "qrre", "w", "wy", "wye", "wyee", "wyrqe", "wyre", "wq", "wqq", "wqwet", "wqee", "wwqt", "wwt", "wt", "wty", "wtye", "wtqt", "wtqr", "wte", "wteq", "wtr", "wtret", "we", "wewey", "wr", "wry", "wryy", "wrw", "wrwe", "wrt", "wre", "wret", "wreer", "t", "ty", "tyy", "tytwq", "tytey", "tye", "tqqw", "tqewy", "tqetq", "tw", "twww", "twtq", "twrew", "ttwrw", "ttt", "ttte", "tte", "tter", "ttert", "tewt", "tee", "tr", "trty", "trtq", "tre", "trr", "e", "ey", "eyrwq", "eq", "eqtrq", "eqr", "eqryq", "ew", "ewy", "ewwty", "et", "etqr", "etr", "ee", "eeytr", "eetw", "eete", "er", "eryy", "eryyt", "erqty", "erw", "erey", "r", "ry", "ryyer", "ryq", "rywtr", "rye", "rq", "rqyww", "rqtww", "rwyy", "rww", "rwwrt", "rwtw", "rwtt", "rwewe", "rwre", "rwrr", "rtytq", "rtett", "rtr", "re", "rr", "rry", "rrr", "rrrw"]], expected: "yqwter" }
  constraints:
    - "1 ≤ len(words) ≤ 100"
    - "1 ≤ len(word) ≤ 100"
    - "Lowercase letters"
  hints:
    - "What does one pair of neighboring words tell you about the letters?"
    - "For each neighboring pair, the first position where they differ gives one rule: that letter comes before the other. Sort the letters topologically using those rules."
    - "edges from adjacent pairs; if a word is longer than the next and starts with it: return \"\"; indeg for each letter; heap = letters with indeg 0; out = \"\"; while heap: c = heappop; out += c; for d in after[c]: indeg[d] -= 1; if indeg[d] == 0: heappush(d); return out if len(out) == number of letters else \"\""
  complexity: { time: "O(total characters + 26 log 26)", space: "O(26²)" }
---
A dictionary of an invented language lists words in sorted order using an unknown order of its letters (a subset of a to z). Return a string of all letters that appear, in an order consistent with the dictionary; if several orders work, return the one that is smallest alphabetically. Return "" if no order is consistent.

```
words = ["wrt", "wrf", "er", "ett", "rftt"]
->  "wertf"

words = ["z", "x"]
->  "zx"
```
