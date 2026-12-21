---
id: coding-lowest-common-manager
title: Lowest common manager in an org chart
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff]
difficulty: medium
tags: [trees, recursion]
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
---
An org chart is a tree in which each person has a list of direct reports. Given the CEO and two employees, return their lowest common manager: the person furthest from the CEO who has both employees in their reporting chain. Each person counts as part of their own chain.

Assume both employees are in the tree and names are unique.
