---
id: coding-lowest-common-manager
title: Lowest common manager in an org chart
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [trees, recursion]
why_asked: "Lowest common ancestor on a general tree, phrased as an org chart; it tests a recursion that reports what it found upward."
signals:
  - "Clarifies the \"own chain\" rule and whether both employees are guaranteed to be present"
  - Writes a recursive solution that reports what it found upward, O(n)
  - Knows the parent-pointer alternative and its trade-offs
  - Considers recursion depth on very deep trees when asked
  - Tests on a small tree drawn by hand
follow_ups:
  - What if you get many queries on the same tree?
  - What if one employee might not be in the tree?
  - How would you do it with parent pointers only?
  - The chain is 100,000 people deep and recursion fails. Now what?
pitfalls:
  - "Assumes a binary tree or a search tree"
  - "Walks from the root once per query with repeated work"
  - "Forgets that a person can be their own manager in the chain"
references:
  - title: "Lowest common ancestor"
    publisher: "Wikipedia"
    url: https://en.wikipedia.org/wiki/Lowest_common_ancestor
    accessed: 2026-12-31
  - title: "Cracking the Coding Interview, 6th edition"
    author: "Gayle Laakmann McDowell"
    publisher: "CareerCup"
    year: 2015
coding:
  signature: "lowestCommonManager(reports: map<string, string[]>, ceo: string, a: string, b: string) -> string"
  todo: "Return the lowest manager of both a and b; reports maps a person to their direct reports."
  examples:
    - { args: [{"ceo": ["ana", "raj"], "ana": ["li", "sam"], "raj": ["kim"], "li": [], "sam": [], "kim": []}, "ceo", "li", "sam"], expected: "ana" }
    - { args: [{"ceo": ["ana", "raj"], "ana": ["li", "sam"], "raj": ["kim"], "li": [], "sam": [], "kim": []}, "ceo", "li", "kim"], expected: "ceo" }
  hidden:
    - { name: "a manager of the other", args: [{"ceo": ["ana", "raj"], "ana": ["li", "sam"], "raj": ["kim"], "li": [], "sam": [], "kim": []}, "ceo", "ana", "li"], expected: "ana" }
    - { name: "the same person", args: [{"ceo": ["ana", "raj"], "ana": ["li", "sam"], "raj": ["kim"], "li": [], "sam": [], "kim": []}, "ceo", "li", "li"], expected: "li" }
    - { args: [{"ceo": ["ana", "raj"], "ana": ["li", "sam"], "raj": ["kim"], "li": [], "sam": [], "kim": []}, "ceo", "ceo", "kim"], expected: "ceo" }
    - { name: "a deep chain", args: [{"a": ["b"], "b": ["c"], "c": ["d", "e"]}, "a", "d", "e"], expected: "c" }
    - { args: [{"a": ["b"], "b": ["c"], "c": ["d", "e"]}, "a", "b", "e"], expected: "b" }
    - { name: "people without reports left out", args: [{"boss": ["x", "y"]}, "boss", "x", "y"], expected: "boss" }
  constraints:
    - "1 ≤ people ≤ 10⁵"
    - "People with no reports may be missing from the map"
    - "Both employees are in the tree"
  hints:
    - "Start at the CEO. For one person, what would you like to know about each of their reports' subtrees?"
    - "Recurse: return how many of the two employees a subtree contains. The first person (deepest) whose subtree holds both is the answer."
    - "def walk(p): found = (p == a) + (p == b) + sum(walk(r) for r in reports.get(p, [])); if found == 2 and answer is None: answer = p; return found"
  complexity: { time: "O(n)", space: "O(h) for the recursion" }
---
An org chart is a tree in which each person has a list of direct reports. Given the CEO and two employees, return their lowest common manager: the person furthest from the CEO who has both employees in their reporting chain. Each person counts as part of their own chain.

```
lowestCommonManager({"ceo": ["ana", "raj"], "ana": ["li", "sam"]}, "ceo", "li", "sam") -> "ana"
lowestCommonManager({"ceo": ["ana", "raj"], "ana": ["li", "sam"]}, "ceo", "li", "raj") -> "ceo"
```

Assume both employees are in the tree and names are unique. The chart is given as a map from each person to their direct reports.
