---
id: coding-keypad-words
title: Words a phone keypad could spell
category: coding
subcategory: backtracking
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [backtracking, strings]
why_asked: A gentle backtracking (or iterative product) problem that tests the empty-input edge case and output order.
signals:
  - Maps each digit to its letters
  - Builds strings digit by digit, by recursion or by extending a list
  - Returns [] for no digits
  - States O(4ⁿ · n)
pitfalls:
  - Returns [""] for an empty input
  - Hard-codes loops for a fixed number of digits
follow_ups:
  - Only keep results that are real words. How do you prune early?
  - Digits come one at a time. Update the results incrementally.
references:
  - title: Backtracking
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Backtracking
    accessed: 2026-12-31
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
coding:
  signature: "keypadWords(digits: string) -> string[]"
  todo: "Return every letter string the digits could spell, in keypad order."
  examples:
    - { args: ["23"], expected: ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"] }
    - { args: [""], expected: [] }
  hidden:
    - { name: "one digit", args: ["7"], expected: ["p", "q", "r", "s"] }
    - { name: "repeated digit", args: ["22"], expected: ["aa", "ab", "ac", "ba", "bb", "bc", "ca", "cb", "cc"] }
    - { name: "four-letter keys", args: ["79"], expected: ["pw", "px", "py", "pz", "qw", "qx", "qy", "qz", "rw", "rx", "ry", "rz", "sw", "sx", "sy", "sz"] }
    - { args: ["468"], expected: ["gmt", "gmu", "gmv", "gnt", "gnu", "gnv", "got", "gou", "gov", "hmt", "hmu", "hmv", "hnt", "hnu", "hnv", "hot", "hou", "hov", "imt", "imu", "imv", "int", "inu", "inv", "iot", "iou", "iov"] }
    - { name: "long input", args: ["2345"], expected: ["adgj", "adgk", "adgl", "adhj", "adhk", "adhl", "adij", "adik", "adil", "aegj", "aegk", "aegl", "aehj", "aehk", "aehl", "aeij", "aeik", "aeil", "afgj", "afgk", "afgl", "afhj", "afhk", "afhl", "afij", "afik", "afil", "bdgj", "bdgk", "bdgl", "bdhj", "bdhk", "bdhl", "bdij", "bdik", "bdil", "begj", "begk", "begl", "behj", "behk", "behl", "beij", "beik", "beil", "bfgj", "bfgk", "bfgl", "bfhj", "bfhk", "bfhl", "bfij", "bfik", "bfil", "cdgj", "cdgk", "cdgl", "cdhj", "cdhk", "cdhl", "cdij", "cdik", "cdil", "cegj", "cegk", "cegl", "cehj", "cehk", "cehl", "ceij", "ceik", "ceil", "cfgj", "cfgk", "cfgl", "cfhj", "cfhk", "cfhl", "cfij", "cfik", "cfil"] }
    - { args: ["9"], expected: ["w", "x", "y", "z"] }
  constraints:
    - "0 ≤ len(digits) ≤ 8"
    - "Digits are 2-9"
  hints:
    - "Each digit multiplies the number of results by its letter count. How can you build results one digit at a time?"
    - "Start from [\"\"] and, for each digit, replace every partial string with one extension per letter of that digit. Handle the empty input first."
    - "if not digits: return []; out = [\"\"]; for d in digits: out = [p + ch for p in out for ch in KEYS[d]]; return out"
  complexity: { time: "O(4ⁿ · n)", space: "O(4ⁿ · n) for the output" }
---
On a phone keypad 2 = abc, 3 = def, 4 = ghi, 5 = jkl, 6 = mno, 7 = pqrs, 8 = tuv, 9 = wxyz. Given a string of digits 2-9, return every string of letters it could spell, in order: first by the first letter’s keypad position, then the second, and so on. Return [] for an empty string.

```
digits = "23"
->  ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"]

digits = ""
->  []
```
