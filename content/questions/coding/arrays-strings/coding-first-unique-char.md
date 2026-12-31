---
id: coding-first-unique-char
title: First character that appears once
category: coding
subcategory: arrays-strings
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [hashing, strings, counting]
why_asked: A warm-up that checks you reach for a frequency count instead of a nested loop, and that you read the question (index, not the character).
signals:
  - Counts characters in one pass and finds the first count of 1 in a second pass
  - States O(n) time and O(1) space for a fixed alphabet
  - Returns -1 when every character repeats
  - Asks whether case matters and which characters can appear
pitfalls:
  - Compares every character with every other one, O(n²)
  - Returns the character instead of its index
  - Uses a set of seen characters, which cannot tell a repeat from a single
follow_ups:
  - The text arrives as a stream. How do you report the first unique character so far after each new one?
  - What changes for full Unicode text?
references:
  - title: Why Can't Programmers.. Program?
    author: Jeff Atwood
    year: 2007
    url: https://blog.codinghorror.com/why-cant-programmers-program/
    accessed: 2026-12-31
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
  - title: Hash table
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Hash_table
    accessed: 2026-12-31
coding:
  signature: "firstUnique(s: string) -> int"
  todo: "Return the index of the first character that appears exactly once, or -1."
  examples:
    - { args: ["deadbeef"], expected: 2 }
    - { args: ["aabb"], expected: -1 }
  hidden:
    - { name: "empty string", args: [""], expected: -1 }
    - { name: "one character", args: ["z"], expected: 0 }
    - { name: "last one unique", args: ["ccbbx"], expected: 4 }
    - { args: ["abcabd"], expected: 2 }
    - { name: "all repeat", args: ["zzzz"], expected: -1 }
    - { args: ["swiss"], expected: 1 }
    - { name: "long input", args: ["gbdbfehfecccbeebegaebfheghdhgahcaachcfbgccechhbahbfhabedahcfacaefhfggehfddcbffbehgecdfchacafehfhcdccdcfcafghefggeabghhdffhfhcccfaadhdcacffbffadcedfdafafeeabdabbhedeefafhbhdfhchdhgcbffgdhhgcbdhbahbcdbbefddgbeabegbhhfgggggefcagecchfgbcggfgcdggebfeddhcebffdebgcaaghbaghhegcfegaefccdafbdgagchfchbcbdbdbaaq"], expected: 300 }
  constraints:
    - "0 ≤ len(s) ≤ 10⁵"
    - "s has only lowercase English letters"
  hints:
    - "You need to know, for each character, how many times it appears in the whole string. How can you find that without rescanning?"
    - "Count every character in one pass (a map or a 26-slot array). Then scan again and return the first index whose character has count 1."
    - "count = {}; for c in s: count[c] = count.get(c, 0) + 1; for i, c in enumerate(s): if count[c] == 1: return i; return -1"
  complexity: { time: "O(n)", space: "O(1) for 26 letters" }
---
A log line is a string of lowercase letters. Return the index of the first character that appears exactly once in it, or -1 if there is none.

```
s = "deadbeef"
->  2

s = "aabb"
->  -1
```
