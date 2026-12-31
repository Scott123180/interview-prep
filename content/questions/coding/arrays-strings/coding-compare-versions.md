---
id: coding-compare-versions
title: Compare two release versions
category: coding
subcategory: arrays-strings
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [strings, parsing]
why_asked: "A practical parsing problem from real tooling: interviewers check careful splitting, numeric comparison and the rule for missing parts."
signals:
  - Splits on dots and compares parts as numbers, not strings
  - Treats a missing part as 0, so 1.2 equals 1.2.0
  - Ignores leading zeros (1.02 equals 1.2)
  - Tests different lengths and equal versions
pitfalls:
  - Compares the strings directly, so 1.10 sorts before 1.9
  - Stops at the shorter version and calls them equal
follow_ups:
  - Add pre-release labels like 2.0.0-beta.
  - Sort a list of versions.
references:
  - title: Tech Interview Handbook
    author: Yangshun Tay
    publisher: GitHub
    url: https://github.com/yangshun/tech-interview-handbook
    accessed: 2026-12-31
  - title: "Engineering Manager Interview Guide: Process, Questions, and Top Tips"
    publisher: Aced (formerly Exponent)
    url: https://www.aced.io/blog/how-to-prepare-for-an-engineering-manager-interview
    accessed: 2026-12-31
coding:
  signature: "compareVersions(a: string, b: string) -> int"
  todo: "Return -1 if a < b, 1 if a > b, else 0."
  examples:
    - { args: ["1.10", "1.9"], expected: 1 }
    - { args: ["1.2", "1.2.0"], expected: 0 }
    - { args: ["0.9.1", "1.0"], expected: -1 }
  hidden:
    - { name: "identical", args: ["3.4.5", "3.4.5"], expected: 0 }
    - { name: "leading zeros", args: ["1.02", "1.2"], expected: 0 }
    - { name: "longer is higher", args: ["2.0.1", "2.0"], expected: 1 }
    - { name: "longer but equal", args: ["4", "4.0.0.0"], expected: 0 }
    - { args: ["7.5.2.4", "7.5.3"], expected: -1 }
    - { name: "big parts", args: ["1.123456789", "1.99999999"], expected: 1 }
    - { args: ["10.0", "9.99"], expected: 1 }
  constraints:
    - "1 ≤ len(a), len(b) ≤ 500"
    - "Each part is a number with at most 9 digits"
    - "No empty parts"
  hints:
    - "Why does comparing the strings directly fail for 1.10 and 1.9?"
    - "Split both on dots, convert each part to a number, and compare position by position up to the longer length, using 0 for a missing part."
    - "x = [int(p) for p in a.split(\".\")]; y = [int(p) for p in b.split(\".\")]; for i in range(max(len(x), len(y))): p = x[i] if i < len(x) else 0; q = …; if p != q: return -1 if p < q else 1; return 0"
  complexity: { time: "O(len(a) + len(b))", space: "O(len(a) + len(b))" }
---
Release versions are numbers separated by dots, like 1.10.2. Compare two versions part by part as numbers; a missing part counts as 0. Return -1 if the first is lower, 1 if it is higher, and 0 if they are equal.

```
a = "1.10"
b = "1.9"
->  1

a = "1.2"
b = "1.2.0"
->  0
```
