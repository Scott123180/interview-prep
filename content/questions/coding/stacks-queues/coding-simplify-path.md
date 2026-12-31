---
id: coding-simplify-path
title: Simplify a file path
category: coding
subcategory: stacks-queues
tracks: [ic, em]
levels: [senior, staff, senior_staff, principal, em, senior_em]
difficulty: medium
tags: [stack, strings, parsing]
why_asked: "Real-world parsing with a stack: interviewers check the rules for \".\", \"..\" at the root, and repeated slashes."
signals:
  - Splits on / and skips empty parts and "."
  - Pops on ".." only when there is something to pop
  - Joins the result with a single leading slash
  - Tests the root and trailing slashes
pitfalls:
  - Lets ".." climb above the root
  - Leaves a trailing slash or double slashes
  - Treats "..." as going up
follow_ups:
  - Support relative paths against a current directory.
  - Resolve symbolic links given as a map.
references:
  - title: Elements of Programming Interviews in Python
    author: Adnan Aziz, Tsung-Hsien Lee and Amit Prakash
    year: 2018
  - title: Stack (abstract data type)
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Stack_(abstract_data_type)
    accessed: 2026-12-31
coding:
  signature: "simplifyPath(path: string) -> string"
  todo: "Return the canonical absolute path."
  examples:
    - { args: ["/home//user/./docs/../music/"], expected: "/home/user/music" }
    - { args: ["/../"], expected: "/" }
  hidden:
    - { name: "root", args: ["/"], expected: "/" }
    - { name: "dots as a name", args: ["/a/.../b"], expected: "/a/.../b" }
    - { name: "up past the root", args: ["/a/../../b"], expected: "/b" }
    - { name: "many slashes", args: ["//x///y//"], expected: "/x/y" }
    - { name: "only dots", args: ["/./././"], expected: "/" }
    - { args: ["/a/./b/../../c/"], expected: "/c" }
    - { args: ["/srv/app/../../etc/./nginx/../ssl"], expected: "/etc/ssl" }
  constraints:
    - "1 ≤ len(path) ≤ 3000"
    - "path starts with /"
    - "Names use letters, digits, ., _"
  hints:
    - "Split the path into parts. What does each kind of part do to the folders you have so far?"
    - "Keep a stack of folder names. Skip empty parts and \".\", pop for \"..\" if the stack is not empty, otherwise push the name."
    - "stack = []; for part in path.split(\"/\"): if part in (\"\", \".\"): continue; if part == \"..\": if stack: stack.pop(); else: stack.append(part); return \"/\" + \"/\".join(stack)"
  complexity: { time: "O(n)", space: "O(n)" }
---
Given an absolute path on a Unix-style file system, return its simplest form. "." means the current folder, ".." the parent (the root’s parent is the root), several slashes count as one, and any other name (even "...") is a folder name. The result starts with one slash, has single slashes between names and no trailing slash.

```
path = "/home//user/./docs/../music/"
->  "/home/user/music"

path = "/../"
->  "/"
```
