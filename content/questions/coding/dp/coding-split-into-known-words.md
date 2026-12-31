---
id: coding-split-into-known-words
title: Can a string be split into known words?
category: coding
subcategory: dp
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [dp, strings, hashing]
why_asked: A prefix DP over a string with a dictionary lookup; it checks you avoid the exponential recursion by remembering results.
signals:
  - Defines ok[i] = the first i characters can be split
  - Puts the dictionary in a hash set
  - Limits the inner loop to the longest word length
  - O(n · L) lookups
pitfalls:
  - Recurses without memoizing, exponential time
  - Greedily takes the longest matching word
follow_ups:
  - Return every possible split.
  - The dictionary is huge. Would a trie help?
references:
  - title: Dynamic programming
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Dynamic_programming
    accessed: 2026-12-31
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
coding:
  signature: "splitsIntoWords(text: string, words: string[]) -> bool"
  todo: "Return true if text can be split into words from the list (reuse allowed)."
  examples:
    - { args: ["applepenapple", ["apple", "pen"]], expected: true }
    - { args: ["catsandog", ["cats", "dog", "sand", "and", "cat"]], expected: false }
  hidden:
    - { name: "empty text", args: ["", ["a"]], expected: true }
    - { name: "one word", args: ["login", ["cache", "cat", "cats", "and", "sand", "dog", "log", "in", "login", "pine", "apple", "pen", "pineapple"]], expected: true }
    - { name: "greedy fails", args: ["catsand", ["cats", "cat", "sand"]], expected: true }
    - { name: "no words", args: ["a", []], expected: false }
    - { args: ["pineapplepenapple", ["cache", "cat", "cats", "and", "sand", "dog", "log", "in", "login", "pine", "apple", "pen", "pineapple"]], expected: true }
    - { name: "many repeats", args: ["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaab", ["a", "aa", "aaa", "aaaa"]], expected: false }
    - { name: "long text", args: ["pineappleandcacheinpineappleloginpenlogsanddogapplepencatsloginloginpineapplepineapplesandandpencatsloginapplelogincatcatsdogpineappleandcatcachesandapplepineappleloginpencachepineapplepineappleandsandinpenandcachepencatcatpineappleapplepineapplepinepineapplecatsandsandlogincatpineapple", ["cache", "cat", "cats", "and", "sand", "dog", "log", "in", "login", "pine", "apple", "pen", "pineapple"]], expected: true }
  constraints:
    - "0 ≤ len(text) ≤ 1000"
    - "0 ≤ len(words) ≤ 1000"
    - "Each word has 1 to 20 lowercase letters"
  hints:
    - "If you know which prefixes of the string can be split, how do you decide for a longer prefix?"
    - "ok[i] is true if some j < i has ok[j] true and text[j:i] in the word set. Start with ok[0] = true."
    - "ok = [True] + [False] * n; for i in range(1, n + 1): for j in range(max(0, i - longest), i): if ok[j] and text[j:i] in words: ok[i] = True; break; return ok[n]"
  complexity: { time: "O(n · L²) with L the longest word", space: "O(n)" }
---
Given a string without spaces and a list of known words, return whether the string can be split into a sequence of known words. Words can be used more than once.

```
text  = "applepenapple"
words = ["apple", "pen"]
->  true

text  = "catsandog"
words = ["cats", "dog", "sand", "and", "cat"]
->  false
```
