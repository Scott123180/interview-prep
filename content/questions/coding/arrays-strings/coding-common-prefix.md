---
id: coding-common-prefix
title: Longest common path prefix
category: coding
subcategory: arrays-strings
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [strings]
why_asked: A short string problem with several clean solutions; interviewers look at edge cases (empty list, empty string) and at stopping early.
signals:
  - Compares characters column by column and stops at the first mismatch or the shortest string
  - Handles an empty list and an empty string
  - States O(total characters) time
  - Mentions sorting and comparing only the first and last string as an alternative
pitfalls:
  - Indexes past the end of a shorter string
  - Returns the first string when the list has only one, but crashes on an empty list
follow_ups:
  - Return the prefix up to the last full path segment (ending in /).
  - Many queries ask for the common prefix of different subsets. What would you build?
references:
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
  - title: Trie
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Trie
    accessed: 2026-12-31
coding:
  signature: "commonPrefix(paths: string[]) -> string"
  todo: "Return the longest prefix shared by every path."
  examples:
    - { args: [["/srv/app/log", "/srv/app/bin", "/srv/apple"]], expected: "/srv/app" }
    - { args: [["abc", "xyz"]], expected: "" }
  hidden:
    - { name: "empty list", args: [[]], expected: "" }
    - { name: "one path", args: [["/tmp"]], expected: "/tmp" }
    - { name: "an empty path", args: [["/a", ""]], expected: "" }
    - { name: "identical", args: [["x/y", "x/y", "x/y"]], expected: "x/y" }
    - { name: "one is a prefix of another", args: [["/var", "/var/log"]], expected: "/var" }
    - { args: [["interview", "internet", "interval"]], expected: "inter" }
    - { args: [["a", "b", "a"]], expected: "" }
  constraints:
    - "0 ≤ len(paths) ≤ 200"
    - "0 ≤ len(paths[i]) ≤ 200"
  hints:
    - "The answer can be no longer than the shortest path. Which character position do you check first?"
    - "Walk one position at a time; at each position check every path. Stop at the first position where a path ends or disagrees."
    - "if not paths: return \"\"; for i, c in enumerate(paths[0]): for p in paths[1:]: if i >= len(p) or p[i] != c: return paths[0][:i]; return paths[0]"
  complexity: { time: "O(total characters)", space: "O(1) beyond the answer" }
---
A storage tool lists file paths and wants the longest string that every path starts with. Return it, or an empty string if there is none or the list is empty.

```
paths = ["/srv/app/log", "/srv/app/bin", "/srv/apple"]
->  "/srv/app"

paths = ["abc", "xyz"]
->  ""
```
