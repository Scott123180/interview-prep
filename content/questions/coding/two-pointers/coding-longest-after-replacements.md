---
id: coding-longest-after-replacements
title: Longest same-letter run after k fixes
category: coding
subcategory: two-pointers
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [sliding-window, strings, counting]
why_asked: A sliding window whose validity test is not obvious (window length minus the most common count), so it shows real understanding of the pattern.
signals:
  - States the window is valid when length - count of its most common letter ≤ k
  - Grows on the right and shrinks on the left by one when invalid
  - Explains why a stale maximum count does not break the answer
  - O(n) time, O(26) space
pitfalls:
  - Tries every substring and counts, O(n² · 26)
  - Shrinks the window by more than one step and loses the best length
follow_ups:
  - Return the run itself.
  - The same question for a binary array with at most k flips.
references:
  - title: Beyond Cracking the Coding Interview
    author: Gayle Laakmann McDowell, Mike Mroczka, Aline Lerner and Nil Mamano
    year: 2025
  - title: Data Structures and Algorithms Introduction
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/code
    accessed: 2026-12-31
coding:
  signature: "longestAfterFixes(s: string, k: int) -> int"
  todo: "Return the longest run of one repeated letter possible after changing at most k letters."
  examples:
    - { args: ["ABAB", 2], expected: 4 }
    - { args: ["AABABBA", 1], expected: 4 }
  hidden:
    - { name: "no changes allowed", args: ["AABBB", 0], expected: 3 }
    - { name: "all changeable", args: ["ABC", 3], expected: 3 }
    - { name: "one letter", args: ["Z", 0], expected: 1 }
    - { name: "already uniform", args: ["QQQQ", 1], expected: 4 }
    - { args: ["ABBBAAB", 2], expected: 6 }
    - { args: ["ABCDE", 1], expected: 2 }
    - { name: "long input", args: ["BAABAAAABBBAAAABBBABBAABAABBBBABBBABAAABBBBABABABAABBBAAABBBBBABAABBBABABABABAABABBABAAAAAAAAABBBABAAABAABABBAAABBAAABAAAABBBBBBABBBBABBABABBAABAABAABBBAABAAABAABAAABAAAAABABBABAAAABABBAABAAABAAAABAAAABBABABBBAAAAAABBBABBAABABABABAAABABAAAABBBAABAABAAAABBAAAAABAABBAABBABBABBAAABBBBABABABABABABABBAABABBABABABBAAABAAAABBBAABBAAAABABBAABAAABBBBABBBAABAAABBBABAABABBABAABBBBBABAABBABAABBBBBAABBBBBABBAB", 10], expected: 35 }
  constraints:
    - "1 ≤ len(s) ≤ 10⁵"
    - "0 ≤ k ≤ len(s)"
    - "s has only uppercase English letters"
  hints:
    - "For a fixed window, how many letters would you have to change to make it all one letter?"
    - "A window is fixable when its length minus the count of its most common letter is at most k. Slide a window and keep letter counts."
    - "count = [0] * 26; left = top = best = 0; for r, c in enumerate(s): count[c] += 1; top = max(top, count[c]); while (r - left + 1) - top > k: count[s[left]] -= 1; left += 1; best = max(best, r - left + 1)"
  complexity: { time: "O(n)", space: "O(1) for 26 letters" }
---
A DNA-style string has uppercase letters. You may change at most k letters to any other letter. Return the length of the longest stretch of one repeated letter you can make.

```
s = "ABAB"
k = 2
->  4

s = "AABABBA"
k = 1
->  4
```
