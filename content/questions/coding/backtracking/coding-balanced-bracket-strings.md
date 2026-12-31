---
id: coding-balanced-bracket-strings
title: Every balanced string of n bracket pairs
category: coding
subcategory: backtracking
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [backtracking, strings, catalan]
why_asked: Backtracking with a validity rule that prunes while building; it checks you never build an invalid prefix.
signals:
  - Adds "(" while fewer than n are used, ")" only while it would not exceed the opens
  - Builds results in lexicographic order
  - Mentions the Catalan number of results
  - O(4ⁿ / √n)
pitfalls:
  - Generates all 2²ⁿ strings and filters them
  - Allows a close bracket before a matching open
follow_ups:
  - Return only the k-th string in order.
  - Allow two kinds of brackets.
references:
  - title: Backtracking
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Backtracking
    accessed: 2026-12-31
  - title: Cracking the Coding Interview, 6th edition
    author: Gayle Laakmann McDowell
    publisher: CareerCup
    year: 2015
coding:
  signature: "bracketStrings(n: int) -> string[]"
  todo: "Return every balanced string of n \"(\" and n \")\", sorted."
  examples:
    - { args: [3], expected: ["((()))", "(()())", "(())()", "()(())", "()()()"] }
    - { args: [1], expected: ["()"] }
  hidden:
    - { name: "two pairs", args: [2], expected: ["(())", "()()"] }
    - { name: "four pairs", args: [4], expected: ["(((())))", "((()()))", "((())())", "((()))()", "(()(()))", "(()()())", "(()())()", "(())(())", "(())()()", "()((()))", "()(()())", "()(())()", "()()(())", "()()()()"] }
    - { name: "five pairs", args: [5], expected: ["((((()))))", "(((()())))", "(((())()))", "(((()))())", "(((())))()", "((()(())))", "((()()()))", "((()())())", "((()()))()", "((())(()))", "((())()())", "((())())()", "((()))(())", "((()))()()", "(()((())))", "(()(()()))", "(()(())())", "(()(()))()", "(()()(()))", "(()()()())", "(()()())()", "(()())(())", "(()())()()", "(())((()))", "(())(()())", "(())(())()", "(())()(())", "(())()()()", "()(((())))", "()((()()))", "()((())())", "()((()))()", "()(()(()))", "()(()()())", "()(()())()", "()(())(())", "()(())()()", "()()((()))", "()()(()())", "()()(())()", "()()()(())", "()()()()()"] }
    - { name: "six pairs", args: [6], expected: ["(((((())))))", "((((()()))))", "((((())())))", "((((()))()))", "((((())))())", "((((()))))()", "(((()(()))))", "(((()()())))", "(((()())()))", "(((()()))())", "(((()())))()", "(((())(())))", "(((())()()))", "(((())())())", "(((())()))()", "(((()))(()))", "(((()))()())", "(((()))())()", "(((())))(())", "(((())))()()", "((()((()))))", "((()(()())))", "((()(())()))", "((()(()))())", "((()(())))()", "((()()(())))", "((()()()()))", "((()()())())", "((()()()))()", "((()())(()))", "((()())()())", "((()())())()", "((()()))(())", "((()()))()()", "((())((())))", "((())(()()))", "((())(())())", "((())(()))()", "((())()(()))", "((())()()())", "((())()())()", "((())())(())", "((())())()()", "((()))((()))", "((()))(()())", "((()))(())()", "((()))()(())", "((()))()()()", "(()(((()))))", "(()((()())))", "(()((())()))", "(()((()))())", "(()((())))()", "(()(()(())))", "(()(()()()))", "(()(()())())", "(()(()()))()", "(()(())(()))", "(()(())()())", "(()(())())()", "(()(()))(())", "(()(()))()()", "(()()((())))", "(()()(()()))", "(()()(())())", "(()()(()))()", "(()()()(()))", "(()()()()())", "(()()()())()", "(()()())(())", "(()()())()()", "(()())((()))", "(()())(()())", "(()())(())()", "(()())()(())", "(()())()()()", "(())(((())))", "(())((()()))", "(())((())())", "(())((()))()", "(())(()(()))", "(())(()()())", "(())(()())()", "(())(())(())", "(())(())()()", "(())()((()))", "(())()(()())", "(())()(())()", "(())()()(())", "(())()()()()", "()((((()))))", "()(((()())))", "()(((())()))", "()(((()))())", "()(((())))()", "()((()(())))", "()((()()()))", "()((()())())", "()((()()))()", "()((())(()))", "()((())()())", "()((())())()", "()((()))(())", "()((()))()()", "()(()((())))", "()(()(()()))", "()(()(())())", "()(()(()))()", "()(()()(()))", "()(()()()())", "()(()()())()", "()(()())(())", "()(()())()()", "()(())((()))", "()(())(()())", "()(())(())()", "()(())()(())", "()(())()()()", "()()(((())))", "()()((()()))", "()()((())())", "()()((()))()", "()()(()(()))", "()()(()()())", "()()(()())()", "()()(())(())", "()()(())()()", "()()()((()))", "()()()(()())", "()()()(())()", "()()()()(())", "()()()()()()"] }
    - { name: "three pairs again", args: [3], expected: ["((()))", "(()())", "(())()", "()(())", "()()()"] }
    - { args: [1], expected: ["()"] }
  constraints:
    - "1 ≤ n ≤ 8"
  hints:
    - "When building left to right, when may you add \"(\" and when \")\"?"
    - "Add \"(\" if fewer than n have been used; add \")\" if it does not exceed the number of \"(\" so far. Trying \"(\" first gives sorted order."
    - "def go(s, opens, closes): if len(s) == 2 * n: out.append(s); return; if opens < n: go(s + \"(\", opens + 1, closes); if closes < opens: go(s + \")\", opens, closes + 1)"
  complexity: { time: "O(4ⁿ / √n)", space: "O(n) besides the output" }
---
Return every string of n opening and n closing round brackets that is balanced, in sorted order (where "(" comes before ")").

```
n = 3
->  ["((()))", "(()())", "(())()", "()(())", "()()()"]

n = 1
->  ["()"]
```
