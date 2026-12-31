---
id: coding-split-into-two-teams
title: Split people into two teams with no rivals together
category: coding
subcategory: graphs
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [graph, bipartite, bfs]
why_asked: Bipartite checking by two-coloring; it tests handling a graph with several components.
signals:
  - Colors each component with BFS or DFS, alternating colors
  - Starts a new coloring from every uncolored person
  - Returns false on the first same-color rivalry
  - O(V + E)
pitfalls:
  - Only colors the component of person 0
  - Treats rivalry as one-way
follow_ups:
  - Return the two teams.
  - Allow three teams. How hard is it now?
references:
  - title: Bipartite graph
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Bipartite_graph
    accessed: 2026-12-31
  - title: The Algorithm Design Manual, 3rd edition
    author: Steven S. Skiena
    publisher: Springer
    year: 2020
coding:
  signature: "twoTeams(people: int, rivals: int[][]) -> bool"
  todo: "Return true if people can be split into two teams with no rivals on the same team."
  examples:
    - { args: [4, [[0, 1], [1, 2], [2, 3], [3, 0]]], expected: true }
    - { args: [3, [[0, 1], [1, 2], [2, 0]]], expected: false }
  hidden:
    - { name: "no rivals", args: [3, []], expected: true }
    - { name: "one pair", args: [2, [[0, 1]]], expected: true }
    - { name: "odd cycle in a second group", args: [6, [[0, 1], [2, 3], [3, 4], [4, 2]]], expected: false }
    - { name: "a star", args: [5, [[0, 1], [0, 2], [0, 3], [0, 4]]], expected: true }
    - { args: [5, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]], expected: false }
    - { name: "large even ring", args: [100, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16], [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22], [22, 23], [23, 24], [24, 25], [25, 26], [26, 27], [27, 28], [28, 29], [29, 30], [30, 31], [31, 32], [32, 33], [33, 34], [34, 35], [35, 36], [36, 37], [37, 38], [38, 39], [39, 40], [40, 41], [41, 42], [42, 43], [43, 44], [44, 45], [45, 46], [46, 47], [47, 48], [48, 49], [49, 50], [50, 51], [51, 52], [52, 53], [53, 54], [54, 55], [55, 56], [56, 57], [57, 58], [58, 59], [59, 60], [60, 61], [61, 62], [62, 63], [63, 64], [64, 65], [65, 66], [66, 67], [67, 68], [68, 69], [69, 70], [70, 71], [71, 72], [72, 73], [73, 74], [74, 75], [75, 76], [76, 77], [77, 78], [78, 79], [79, 80], [80, 81], [81, 82], [82, 83], [83, 84], [84, 85], [85, 86], [86, 87], [87, 88], [88, 89], [89, 90], [90, 91], [91, 92], [92, 93], [93, 94], [94, 95], [95, 96], [96, 97], [97, 98], [98, 99], [99, 0]]], expected: true }
    - { name: "large odd ring", args: [99, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16], [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22], [22, 23], [23, 24], [24, 25], [25, 26], [26, 27], [27, 28], [28, 29], [29, 30], [30, 31], [31, 32], [32, 33], [33, 34], [34, 35], [35, 36], [36, 37], [37, 38], [38, 39], [39, 40], [40, 41], [41, 42], [42, 43], [43, 44], [44, 45], [45, 46], [46, 47], [47, 48], [48, 49], [49, 50], [50, 51], [51, 52], [52, 53], [53, 54], [54, 55], [55, 56], [56, 57], [57, 58], [58, 59], [59, 60], [60, 61], [61, 62], [62, 63], [63, 64], [64, 65], [65, 66], [66, 67], [67, 68], [68, 69], [69, 70], [70, 71], [71, 72], [72, 73], [73, 74], [74, 75], [75, 76], [76, 77], [77, 78], [78, 79], [79, 80], [80, 81], [81, 82], [82, 83], [83, 84], [84, 85], [85, 86], [86, 87], [87, 88], [88, 89], [89, 90], [90, 91], [91, 92], [92, 93], [93, 94], [94, 95], [95, 96], [96, 97], [97, 98], [98, 0]]], expected: false }
  constraints:
    - "1 ≤ people ≤ 2000"
    - "0 ≤ len(rivals) ≤ 10⁴"
  hints:
    - "Put one person on team A. Where must their rivals go? And the rivals of those?"
    - "Color people with BFS, giving each rival the opposite team. A rival already on the same team means it is impossible. Start again from every person not yet colored."
    - "team = [-1] * n; for s in range(n): if team[s] != -1: continue; team[s] = 0; queue = [s]; while queue: u = pop; for v in adj[u]: if team[v] == -1: team[v] = 1 - team[u]; push v; elif team[v] == team[u]: return False; return True"
  complexity: { time: "O(V + E)", space: "O(V + E)" }
---
People are numbered 0 to people - 1. Each pair [a, b] in rivals must be on different teams. Return whether everyone can be split into two teams this way.

```
people = 4
rivals = [[0, 1], [1, 2], [2, 3], [3, 0]]
->  true

people = 3
rivals = [[0, 1], [1, 2], [2, 0]]
->  false
```
