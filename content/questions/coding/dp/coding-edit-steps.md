---
id: coding-edit-steps
title: Fewest edits to turn one name into another
category: coding
subcategory: dp
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [dp, strings, edit-distance]
why_asked: Edit distance is the reference two-dimensional DP; interviewers check the three operations and the base row and column.
signals:
  - Defines D[i][j] for prefixes with base cases D[i][0] = i and D[0][j] = j
  - Takes 1 + min(insert, delete, replace), or the diagonal on a match
  - Reduces space to one row
  - O(m · n)
pitfalls:
  - Forgets the base row and column
  - Counts a match as an edit
  - Tries a greedy alignment
follow_ups:
  - Return the list of edits.
  - Replacing costs 2 while insert and delete cost 1.
references:
  - title: Levenshtein distance
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Levenshtein_distance
    accessed: 2026-12-31
  - title: The Algorithm Design Manual, 3rd edition
    author: Steven S. Skiena
    publisher: Springer
    year: 2020
coding:
  signature: "editSteps(source: string, goal: string) -> int"
  todo: "Return the fewest single-character inserts, deletes or replaces."
  examples:
    - { args: ["horse", "ros"], expected: 3 }
    - { args: ["intention", "execution"], expected: 5 }
  hidden:
    - { name: "both empty", args: ["", ""], expected: 0 }
    - { name: "insert all", args: ["", "abc"], expected: 3 }
    - { name: "delete all", args: ["abc", ""], expected: 3 }
    - { name: "same", args: ["same", "same"], expected: 0 }
    - { name: "one replace", args: ["cat", "cut"], expected: 1 }
    - { args: ["kitten", "sitting"], expected: 3 }
    - { name: "long strings", args: ["bccccbcaccbabbcbacbbcabcbcaacbaccbccccabbaccaabbbacabbcbcbcbbacbcabaaababbbbabcaccabbabbcabaaccabbbcbaaccababacaaabbbaabccbcccabbabcbaacbbaababbcbbcbbcbcbbccacacbaccaaacbcbcbaabaabacbcacbacaccbabcbbccccbbabaaacaaccbaababaaccababccccacbacbcacaabaaccaaccacacaaacbbbabacabcaccaaccbacaacaccccbbbcacaccbbaaacccbcbcbcacacacbabcbbcbbbccaccbaabacbbbabcabccbcbcbbabaaaaaaaaaaccaacabcaabaabcbbbabbccaabcccbaaac", "abbaacaaaccaacbccbcaabcbbcbbaaacacbbccacacabbababbcaabbabcbbabcabcabaccbabcbccbcbcccaabbaaaacabccbcbabbabcccaaacccbccabbbabbbbbacbbcbcbcaccacbccabcbcacabcacbabcbcaacbbacbcbabbccacbbabcbbcaccccbcacbcbcaaaacbaacaabccbacacabcbabbccbcbccccbacabcbacccccccbaacbbcbccaacaaccccbbcabbbaacbbabbabcbbaaccbcbccaacccacacbcbaaacaaabcababcbbacaabaaaccacbcabaacccbccbabcbbacabccaacabbabbaccaccbacbccaabbcaacbcbbaccbbcaccbbbcbcccbcaaaabbcabaabccbaccababbcbbcbcccbcbaa"], expected: 189 }
  constraints:
    - "0 ≤ len(source), len(goal) ≤ 500"
  hints:
    - "Look at the last characters. If they match, what is left? If not, what three things could the last edit be?"
    - "D[i][j] = D[i - 1][j - 1] if the characters match, else 1 + min(D[i - 1][j] (delete), D[i][j - 1] (insert), D[i - 1][j - 1] (replace))."
    - "prev = list(range(n + 1)); for i, ch in enumerate(source, 1): cur = [i]; for j, d in enumerate(goal, 1): cur.append(prev[j - 1] if ch == d else 1 + min(prev[j], cur[j - 1], prev[j - 1])); prev = cur; return prev[n]"
  complexity: { time: "O(m · n)", space: "O(n)" }
---
Return the fewest single-character edits (insert a character, delete a character, or replace a character) that turn the first string into the second.

```
source = "horse"
goal   = "ros"
->  3

source = "intention"
goal   = "execution"
->  5
```
