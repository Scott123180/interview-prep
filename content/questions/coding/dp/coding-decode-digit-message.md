---
id: coding-decode-digit-message
title: Ways to decode a digit message
category: coding
subcategory: dp
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [dp, strings, counting]
why_asked: A counting DP with tricky zeros; interviewers use it to see whether you enumerate edge cases before coding.
signals:
  - Defines ways[i] for the first i digits
  - Adds ways[i - 1] for a valid single digit (1-9) and ways[i - 2] for a valid pair (10-26)
  - Handles zeros and leading zeros
  - O(n) time, O(1) space
pitfalls:
  - Treats "0" as a letter
  - Accepts "06" as a pair
  - Recurses without memoizing
follow_ups:
  - A "*" digit means any of 1-9.
  - Return one decoding.
references:
  - title: Dynamic programming
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Dynamic_programming
    accessed: 2026-12-31
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "decodeWays(message: string) -> long"
  todo: "Return the number of ways to decode with 1→a … 26→z."
  examples:
    - { args: ["12"], expected: 2 }
    - { args: ["226"], expected: 3 }
  hidden:
    - { name: "just zero", args: ["0"], expected: 0 }
    - { name: "leading zero", args: ["06"], expected: 0 }
    - { name: "ten", args: ["10"], expected: 1 }
    - { name: "double zero", args: ["100"], expected: 0 }
    - { name: "twenty seven", args: ["27"], expected: 1 }
    - { args: ["11106"], expected: 2 }
    - { name: "long message", args: ["111111111111111111111111111111111111111111111111111111111111"], expected: 2504730781961 }
  constraints:
    - "1 ≤ len(message) ≤ 100"
    - "Digits only"
    - "The answer fits in a signed 64-bit integer"
  hints:
    - "The last letter used either one digit or two. When is each choice allowed?"
    - "ways[i] = (ways[i - 1] if digit i is 1-9) + (ways[i - 2] if digits i - 1, i form 10-26)."
    - "prev, cur = 1, 1 if s[0] != \"0\" else 0; for i in 1..n-1: nxt = (cur if s[i] != \"0\" else 0) + (prev if 10 <= int(s[i-1:i+1]) <= 26 else 0); prev, cur = cur, nxt; return cur"
  complexity: { time: "O(n)", space: "O(1)" }
---
A message of digits was encoded with 1 = a, 2 = b, …, 26 = z. Return the number of ways to decode it. A digit group with a leading zero (like 06) is not valid.

```
message = "12"
->  2

message = "226"
->  3
```
