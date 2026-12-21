---
id: coding-compress-runs
title: Compress repeated characters
category: coding
subcategory: arrays-strings
tracks: [ic]
levels: [senior]
difficulty: easy
tags: [strings, two-pointers]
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
---
Write a function that compresses a string by replacing each run of the same character with the character followed by the run length, but only when that makes the result shorter. Otherwise return the original string.

```
compress("aaabccdddd") -> "a3b1c2d4"
compress("abc")        -> "abc"    (a1b1c1 would be longer)
compress("")           -> ""
```

Then write the matching `decompress`, assuming the original string contains letters only.
