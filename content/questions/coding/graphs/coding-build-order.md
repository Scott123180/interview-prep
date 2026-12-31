---
id: coding-build-order
title: Order build steps with dependencies
category: coding
subcategory: graphs
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [graphs, topological-sort]
why_asked: "Topological sorting from a familiar story (package builds); it checks cycle detection and a deterministic order."
signals:
  - Models the problem as a directed graph and recognizes a topological sort
  - Implements Kahn's algorithm, or DFS with visiting states, correctly
  - Detects a cycle and reports it usefully
  - States O(V + E) and why
  - Handles packages with no dependencies and duplicate edges
follow_ups:
  - How would you build independent packages in parallel?
  - How would you report the packages that form the cycle?
  - One package changes. Which ones need rebuilding?
  - How do you make the order the same on every run?
pitfalls:
  - "Reverses the dependency direction"
  - "Loops forever or returns a partial order when there is a cycle"
  - "Forgets packages with no dependencies"
references:
  - title: "Topological sorting"
    publisher: "Wikipedia"
    url: https://en.wikipedia.org/wiki/Topological_sorting
    accessed: 2026-12-31
  - title: "Introduction to Algorithms, 4th edition"
    author: "Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein"
    publisher: "MIT Press"
    year: 2022
coding:
  signature: "buildOrder(packages: string[], deps: string[][]) -> string[]"
  todo: "Return a build order, or [] when a cycle makes it impossible."
  examples:
    - { args: [["api", "db", "ui", "auth"], [["db", "api"], ["auth", "api"], ["api", "ui"]]], expected: ["auth", "db", "api", "ui"] }
    - { args: [["a", "b"], [["a", "b"], ["b", "a"]]], expected: [] }
  hidden:
    - { name: "one package", args: [["x"], []], expected: ["x"] }
    - { name: "no dependencies", args: [["c", "b", "a"], []], expected: ["a", "b", "c"] }
    - { args: [["a", "b", "c"], [["c", "a"]]], expected: ["b", "c", "a"] }
    - { name: "duplicate edge", args: [["a", "b"], [["a", "b"], ["a", "b"]]], expected: ["a", "b"] }
    - { args: [["web", "api", "db", "cache"], [["db", "api"], ["cache", "api"], ["api", "web"]]], expected: ["cache", "db", "api", "web"] }
    - { name: "cycle among some", args: [["a", "b", "c", "d"], [["a", "b"], ["b", "c"], ["c", "b"]]], expected: [] }
    - { name: "alphabetical among ready", args: [["b", "a", "d", "c"], [["b", "a"]]], expected: ["b", "a", "c", "d"] }
  constraints:
    - "1 ≤ packages ≤ 10⁴"
    - "Every dependency names listed packages"
    - "When several packages are ready, build the alphabetically first one next"
  hints:
    - "Draw the packages as a graph with an arrow from each dependency to what needs it. Which packages can you build first?"
    - "Count each package's unbuilt dependencies. Build packages whose count is zero, and lower the counts of what depends on them (Kahn's algorithm)."
    - "indegree[p] = number of deps of p; ready = min-heap of p with indegree 0; while ready: p = pop; out.append(p); for q in needs[p]: indegree[q] -= 1; if 0: push q; return out if len(out) == len(packages) else []"
    - "Use a min-heap (priority queue) for the ready packages so the alphabetically first one always comes next, and count duplicate edges consistently."
  complexity: { time: "O((V + E) log V)", space: "O(V + E)" }
---
You are given a list of packages and a list of dependencies, where [a, b] means a must be built before b. Return an order in which every package can be built, or report that it is impossible because of a cycle.

```
packages = [api, db, ui, auth]
deps     = [[db, api], [auth, api], [api, ui]]
->  auth, db, api, ui
```

When several packages are ready, build the alphabetically first one next, so the order is unique. Return an empty list when a cycle makes it impossible.
