---
id: coding-feature-flag-combos
title: Every combination of feature flags
category: coding
subcategory: backtracking
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [backtracking, subsets, bit-manipulation]
why_asked: Generating all subsets is the base of backtracking; interviewers check the 2ⁿ output size and a clean include/exclude recursion.
signals:
  - Builds subsets by including or excluding each flag (or by counting through bitmasks)
  - Copies the current subset when recording it
  - States O(n · 2ⁿ) time and output size
  - Keeps each subset in the input order
pitfalls:
  - Appends the same list object, so every recorded subset ends up equal
  - Misses the empty subset
follow_ups:
  - The input has duplicates. Return each subset once.
  - Return only subsets of size k.
references:
  - title: Backtracking
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Backtracking
    accessed: 2026-12-31
  - title: The Algorithm Design Manual, 3rd edition
    author: Steven S. Skiena
    publisher: Springer
    year: 2020
coding:
  signature: "flagCombos(flags: string[]) -> string[][]"
  todo: "Return every subset of flags, each in input order (any order of subsets)."
  compare: unordered
  examples:
    - { args: [["a", "b"]], expected: [[], ["a"], ["b"], ["a", "b"]] }
    - { args: [["dark"]], expected: [[], ["dark"]] }
  hidden:
    - { name: "no flags", args: [[]], expected: [[]] }
    - { args: [["x", "y", "z"]], expected: [[], ["z"], ["y"], ["y", "z"], ["x"], ["x", "z"], ["x", "y"], ["x", "y", "z"]] }
    - { name: "four flags", args: [["beta", "cache", "dark", "eu"]], expected: [[], ["eu"], ["dark"], ["dark", "eu"], ["cache"], ["cache", "eu"], ["cache", "dark"], ["cache", "dark", "eu"], ["beta"], ["beta", "eu"], ["beta", "dark"], ["beta", "dark", "eu"], ["beta", "cache"], ["beta", "cache", "eu"], ["beta", "cache", "dark"], ["beta", "cache", "dark", "eu"]] }
    - { name: "order is kept", args: [["z", "a"]], expected: [[], ["a"], ["z"], ["z", "a"]] }
    - { name: "six flags", args: [["f0", "f1", "f2", "f3", "f4", "f5"]], expected: [[], ["f5"], ["f4"], ["f4", "f5"], ["f3"], ["f3", "f5"], ["f3", "f4"], ["f3", "f4", "f5"], ["f2"], ["f2", "f5"], ["f2", "f4"], ["f2", "f4", "f5"], ["f2", "f3"], ["f2", "f3", "f5"], ["f2", "f3", "f4"], ["f2", "f3", "f4", "f5"], ["f1"], ["f1", "f5"], ["f1", "f4"], ["f1", "f4", "f5"], ["f1", "f3"], ["f1", "f3", "f5"], ["f1", "f3", "f4"], ["f1", "f3", "f4", "f5"], ["f1", "f2"], ["f1", "f2", "f5"], ["f1", "f2", "f4"], ["f1", "f2", "f4", "f5"], ["f1", "f2", "f3"], ["f1", "f2", "f3", "f5"], ["f1", "f2", "f3", "f4"], ["f1", "f2", "f3", "f4", "f5"], ["f0"], ["f0", "f5"], ["f0", "f4"], ["f0", "f4", "f5"], ["f0", "f3"], ["f0", "f3", "f5"], ["f0", "f3", "f4"], ["f0", "f3", "f4", "f5"], ["f0", "f2"], ["f0", "f2", "f5"], ["f0", "f2", "f4"], ["f0", "f2", "f4", "f5"], ["f0", "f2", "f3"], ["f0", "f2", "f3", "f5"], ["f0", "f2", "f3", "f4"], ["f0", "f2", "f3", "f4", "f5"], ["f0", "f1"], ["f0", "f1", "f5"], ["f0", "f1", "f4"], ["f0", "f1", "f4", "f5"], ["f0", "f1", "f3"], ["f0", "f1", "f3", "f5"], ["f0", "f1", "f3", "f4"], ["f0", "f1", "f3", "f4", "f5"], ["f0", "f1", "f2"], ["f0", "f1", "f2", "f5"], ["f0", "f1", "f2", "f4"], ["f0", "f1", "f2", "f4", "f5"], ["f0", "f1", "f2", "f3"], ["f0", "f1", "f2", "f3", "f5"], ["f0", "f1", "f2", "f3", "f4"], ["f0", "f1", "f2", "f3", "f4", "f5"]] }
    - { args: [["one", "two", "six", "ten", "big"]], expected: [[], ["big"], ["ten"], ["ten", "big"], ["six"], ["six", "big"], ["six", "ten"], ["six", "ten", "big"], ["two"], ["two", "big"], ["two", "ten"], ["two", "ten", "big"], ["two", "six"], ["two", "six", "big"], ["two", "six", "ten"], ["two", "six", "ten", "big"], ["one"], ["one", "big"], ["one", "ten"], ["one", "ten", "big"], ["one", "six"], ["one", "six", "big"], ["one", "six", "ten"], ["one", "six", "ten", "big"], ["one", "two"], ["one", "two", "big"], ["one", "two", "ten"], ["one", "two", "ten", "big"], ["one", "two", "six"], ["one", "two", "six", "big"], ["one", "two", "six", "ten"], ["one", "two", "six", "ten", "big"]] }
  constraints:
    - "0 ≤ len(flags) ≤ 12"
    - "Flag names are distinct"
  hints:
    - "For each flag there are two choices. How many combinations does that make, and how could you walk through them?"
    - "Recurse over the flags: at each one, branch into “leave it out” and “put it in”. Record the current choice when you pass the last flag."
    - "out = []; cur = []; def go(i): if i == n: out.append(cur[:]); return; go(i + 1); cur.append(flags[i]); go(i + 1); cur.pop(); go(0); return out"
  complexity: { time: "O(n · 2ⁿ)", space: "O(n) besides the output" }
---
Given distinct feature flag names, return every combination of them that could be switched on, including none. Within a combination keep the flags in input order; the combinations may come in any order.

```
flags = ["a", "b"]
->  [[], ["a"], ["b"], ["a", "b"]]

flags = ["dark"]
->  [[], ["dark"]]
```
