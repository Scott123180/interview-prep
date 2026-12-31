---
id: coding-compress-runs
title: Compress repeated characters
category: coding
subcategory: arrays-strings
tracks: [ic]
levels: [senior, staff]
difficulty: easy
tags: [strings, two-pointers]
why_asked: "A warm-up that shows whether you clarify the rules (when is compressing worth it?) and build strings efficiently."
signals:
  - "Clarifies the input: character set, empty string, very long runs"
  - Single pass with a running count, O(n) time
  - Builds the output efficiently, not by repeated string concatenation
  - Handles multi-digit counts in decompress
  - "Tests edge cases out loud: empty, one character, all the same, no repeats"
follow_ups:
  - What changes if the input can contain digits?
  - How would you compress a file too big for memory?
  - What is the longest the output can be?
  - How would you test it?
pitfalls:
  - "Concatenates strings in a loop, which is quadratic in some languages"
  - "Forgets the last run after the loop"
  - "Returns the compressed form even when it is longer"
references:
  - title: "Why Can't Programmers.. Program?"
    author: "Jeff Atwood"
    year: 2007
    url: https://blog.codinghorror.com/why-cant-programmers-program/
    accessed: 2026-12-31
  - title: "Cracking the Coding Interview, 6th edition"
    author: "Gayle Laakmann McDowell"
    publisher: "CareerCup"
    year: 2015
coding:
  signature: "compress(s: string) -> string"
  todo: "Return the run-length form when it is shorter, else s."
  examples:
    - { args: ["aaabccdddd"], expected: "a3b1c2d4" }
    - { args: ["abc"], expected: "abc" }
    - { args: [""], expected: "" }
  hidden:
    - { name: "one character", args: ["a"], expected: "a" }
    - { name: "same length keeps the original", args: ["aa"], expected: "aa" }
    - { args: ["aaa"], expected: "a3" }
    - { args: ["aabbcc"], expected: "aabbcc" }
    - { name: "two-digit run", args: ["zzzzzzzzzzzz"], expected: "z12" }
    - { name: "case matters", args: ["aaAA"], expected: "aaAA" }
    - { args: ["abbbbbbbbbbbbbbbbbbbbbbbb"], expected: "a1b24" }
  constraints:
    - "0 ≤ len(s) ≤ 10⁵"
    - "Letters only; a and A are different characters"
  hints:
    - "Walk the string once, keeping the current character and the length of its run."
    - "When a run ends, append the character and its count to a list of pieces; join them at the end and compare the length with the original."
    - "pieces = []; i = 0; while i < n: j = i; while j < n and s[j] == s[i]: j += 1; pieces += [s[i], str(j - i)]; i = j; out = join(pieces); return out if len(out) < n else s"
  complexity: { time: "O(n)", space: "O(n)" }
---
Write a function that compresses a string by replacing each run of the same character with the character followed by the run length, but only when that makes the result shorter. Otherwise return the original string.

```
compress("aaabccdddd") -> "a3b1c2d4"
compress("abc")        -> "abc"    (a1b1c1 would be longer)
compress("")           -> ""
```

Then write the matching `decompress`, assuming the original string contains letters only. The tests check `compress`; talk `decompress` through with your interviewer.
