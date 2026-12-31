---
id: coding-clean-palindrome
title: Palindrome after cleaning the text
category: coding
subcategory: two-pointers
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [two-pointers, strings]
why_asked: "A first two-pointer problem: it checks you can skip characters on both sides without building a cleaned copy, and that you clarify the rules."
signals:
  - Walks two pointers inward, skipping characters that are not letters or digits
  - Compares case-insensitively
  - Uses O(1) extra space
  - Tests an empty string and a string of only punctuation
pitfalls:
  - Skips characters on one side and then compares out of range
  - Treats upper and lower case as different
follow_ups:
  - Allow deleting at most one character.
  - Find the longest palindromic substring.
references:
  - title: Data Structures and Algorithms Introduction
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/code
    accessed: 2026-12-31
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
coding:
  signature: "cleanPalindrome(text: string) -> bool"
  todo: "Return true if the letters and digits read the same both ways, ignoring case."
  examples:
    - { args: ["Never odd or even"], expected: true }
    - { args: ["Was it a cat I saw?"], expected: true }
    - { args: ["Step on pets!"], expected: false }
  hidden:
    - { name: "empty text", args: [""], expected: true }
    - { name: "only punctuation", args: [".,!? "], expected: true }
    - { name: "one letter", args: ["x"], expected: true }
    - { name: "digits count", args: ["12a21"], expected: true }
    - { name: "digits differ", args: ["1a2"], expected: false }
    - { args: ["No lemon, no melon"], expected: true }
    - { args: ["ab_a"], expected: true }
    - { args: ["race a car"], expected: false }
  constraints:
    - "0 ≤ len(text) ≤ 2 · 10⁵"
    - "Printable ASCII characters"
  hints:
    - "Compare the first and last characters that count, then move inward. What do you do with characters that do not count?"
    - "Keep i at the start and j at the end. Move each past characters that are not letters or digits, compare lower-cased characters, then step both."
    - "i, j = 0, len(t) - 1; while i < j: while i < j and not t[i].isalnum(): i += 1; while i < j and not t[j].isalnum(): j -= 1; if t[i].lower() != t[j].lower(): return False; i += 1; j -= 1; return True"
  complexity: { time: "O(n)", space: "O(1)" }
---
A puzzle site checks whether a phrase is a palindrome once spaces, punctuation and case are ignored: only letters and digits count. Return whether it is.

```
text = "Never odd or even"
->  true

text = "Was it a cat I saw?"
->  true
```
