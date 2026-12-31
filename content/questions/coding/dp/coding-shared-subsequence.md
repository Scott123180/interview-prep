---
id: coding-shared-subsequence
title: Longest subsequence two changelogs share
category: coding
subcategory: dp
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [dp, strings, lcs]
why_asked: The longest common subsequence table, the base of diff tools; it tests a two-dimensional recurrence and space saving.
signals:
  - Defines the table over prefixes of both strings
  - Takes the diagonal + 1 on a match, else the max of left and up
  - Reduces space to one or two rows
  - O(m · n)
pitfalls:
  - Confuses subsequence with substring
  - Off by one in the table indices
follow_ups:
  - Return the subsequence itself.
  - How does a diff tool use this?
references:
  - title: Longest common subsequence
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Longest_common_subsequence
    accessed: 2026-12-31
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
coding:
  signature: "sharedLength(a: string, b: string) -> int"
  todo: "Return the length of the longest common subsequence."
  examples:
    - { args: ["abcde", "ace"], expected: 3 }
    - { args: ["abc", "def"], expected: 0 }
  hidden:
    - { name: "one empty", args: ["", "abc"], expected: 0 }
    - { name: "identical", args: ["abc", "abc"], expected: 3 }
    - { name: "one letter", args: ["a", "a"], expected: 1 }
    - { name: "reversed", args: ["abcd", "dcba"], expected: 1 }
    - { args: ["oxcpqrsvwf", "shmtulqrypy"], expected: 2 }
    - { name: "long strings", args: ["gacgtgagtcgagcagctccaactttaacgaggttgtcgagcgtgagcgtgttaaatgcggaaatttggcaaacagccatgttcgcaataactcgacgttagtacaatccgacgctcataacattgactaaaacagaagtacatgggtgctatcctattgaataagacgcaccagctaagttgtcggcataggaggatgctgaacattccaaactgtatagtactctccctagaaactgagtggggagggtaccctctgttcttacgctcgttgtccgagtggtatggctcgtagtattggaggtgcacacgggcccacattgagtctggaaatccagcctggtcaaccaaatcctggggcccaccatcgtggtgaagaacagtaggtaccatgcccaactagggcgccttaatcatcatctacctgcgaacttaatattagctggcgtccgacagctgagagggacgtggtcggaagagcgggatctgttacactcactgcaacatgttctaaactagaacaccactccacaccattgcgtacgatatgggagcattccgtttacgagggctgccggcggctcattggttagctaaggctgcccacggcaacacctcgccgaggtggcgttctatatacacctgtatcccggaaaatggtacaattctgccacgccatattaaaatcgatactaaacctatatgtcttcccttcggccgcgtaactacccgtctcacataaagtccagactagaatgtgggcggaccgtggtgcgatacaacggagaggcgttaagttg", "agagcgcgtctctacataatccttttacttgtgatggttttagacgtcagcctgacatcattgaggcgacacgcttatcagcagaaggagcttcaggatctacactccggtatgtatcatacggcatctcatcccagagtgacgagcctaatagcggatactggctcgctggtgaatgctgaagggagatccaaggcactttaaggcacacacacaatagcctggtgcagaagcaatagaggccagcagcagttgttaaggttaaatccagacttccttgctcatctatcttgtgttagaggcgacgaggtaacttggacaagcattgtatgctgtagattcccctccccaaaccgtgcctgtatgtcggtggtgtgaggaaaccgatctttactgtagcacacaataacgcccttgttgtcgctgattaacgaaatcccgtctcaaggcgggcggtttaaacacgctattttgcagagtcactgggtcgccgacataactcacgatcccgctgcatagttcctccctgtcccaaggtccactgcactcggttcgtgccgcgtcccggaaataggcacataccctgtaaatacgatccagagctgcccttcctcgtggctgatgccagtcgaagcgctcacttactcgagtgatagagatgaccctgaggtaatgcaccctggacggaacgagattgtga"], expected: 492 }
  constraints:
    - "0 ≤ len(a), len(b) ≤ 1000"
  hints:
    - "Compare the last characters of the two strings. What happens if they match? If they do not?"
    - "Let L[i][j] be the answer for the first i and j characters. A match gives L[i - 1][j - 1] + 1; otherwise max(L[i - 1][j], L[i][j - 1])."
    - "prev = [0] * (n + 1); for ch in a: cur = [0]; for j, d in enumerate(b): cur.append(prev[j] + 1 if ch == d else max(prev[j + 1], cur[j])); prev = cur; return prev[n]"
  complexity: { time: "O(m · n)", space: "O(n)" }
---
Return the length of the longest sequence of characters that appears, in order but not necessarily together, in both strings.

```
a = "abcde"
b = "ace"
->  3

a = "abc"
b = "def"
->  0
```
