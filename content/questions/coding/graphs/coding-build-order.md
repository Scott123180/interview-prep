---
id: coding-build-order
title: Order build steps with dependencies
category: coding
subcategory: graphs
tracks: [ic]
levels: [senior, staff]
difficulty: medium
tags: [graphs, topological-sort]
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
---
You are given a list of packages and a list of dependencies, where [a, b] means a must be built before b. Return an order in which every package can be built, or report that it is impossible because of a cycle.

```
packages = [api, db, ui, auth]
deps     = [[db, api], [auth, api], [api, ui]]
->  db, auth, api, ui   (auth, db, api, ui is also fine)
```
