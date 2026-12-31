---
id: coding-group-anagrams
title: Group tags with the same letters
category: coding
subcategory: arrays-strings
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [hashing, strings, anagram]
why_asked: Tests choosing a good hash key (sorted letters or letter counts) and producing a well-defined output order.
signals:
  - Keys each word by its sorted letters or by a 26-count tuple
  - Groups in one pass with a map, O(n · k log k) or O(n · k)
  - Produces the output order the statement asks for
  - Handles empty strings and duplicates
pitfalls:
  - Compares every pair of words, O(n² · k)
  - Uses a mutable list as a map key
  - Returns groups in an arbitrary order when the order was specified
follow_ups:
  - Which key is faster for long words, sorting or counting?
  - The list does not fit in memory. How do you group it?
references:
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
  - title: Hash table
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Hash_table
    accessed: 2026-12-31
coding:
  signature: "groupAnagrams(tags: string[]) -> string[][]"
  todo: "Group tags that use the same letters; sort each group and order groups by their first tag."
  examples:
    - { args: [["tea", "eat", "bat", "ate", "tab", "cat"]], expected: [["ate", "eat", "tea"], ["bat", "tab"], ["cat"]] }
    - { args: [["x"]], expected: [["x"]] }
  hidden:
    - { name: "empty list", args: [[]], expected: [] }
    - { name: "an empty tag", args: [["", "a", ""]], expected: [["", ""], ["a"]] }
    - { name: "duplicates", args: [["ab", "ba", "ab"]], expected: [["ab", "ab", "ba"]] }
    - { name: "no groups", args: [["abc", "def", "ghi"]], expected: [["abc"], ["def"], ["ghi"]] }
    - { args: [["listen", "silent", "enlist", "google", "gogole"]], expected: [["enlist", "listen", "silent"], ["gogole", "google"]] }
    - { args: [["aab", "aba", "baa", "abb", "bab"]], expected: [["aab", "aba", "baa"], ["abb", "bab"]] }
  constraints:
    - "0 ≤ len(tags) ≤ 10⁴"
    - "0 ≤ len(tags[i]) ≤ 100"
    - "Only lowercase English letters"
  hints:
    - "Two tags belong together when some description of their letters is equal. What description ignores order?"
    - "Use the sorted letters (or a tuple of 26 counts) as a map key, and append each tag to its key’s list."
    - "groups = {}; for t in tags: groups.setdefault(\"\".join(sorted(t)), []).append(t); out = [sorted(g) for g in groups.values()]; return sorted(out)"
  complexity: { time: "O(n · k log k) for n tags of length k", space: "O(n · k)" }
---
A blog wants to merge tags that are rearrangements of each other. Group the tags whose letters are the same, with the same counts. Sort the tags inside each group alphabetically, and order the groups alphabetically by their first tag.

```
tags = ["tea", "eat", "bat", "ate", "tab", "cat"]
->  [["ate", "eat", "tea"], ["bat", "tab"], ["cat"]]

tags = ["x"]
->  [["x"]]
```
