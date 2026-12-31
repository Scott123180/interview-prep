---
id: coding-redundant-cable
title: The cable that made a loop
category: coding
subcategory: graphs
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [graph, union-find, cycle-detection]
why_asked: Union-find used to detect the first edge that closes a cycle, with a tie-break that rewards reading the statement.
signals:
  - Processes cables in order with union-find
  - Returns the first cable whose ends are already connected
  - Explains why that cable is also the last one in input order that could be removed
  - Near-linear time
pitfalls:
  - Runs a DFS for every cable, O(E²)
  - Returns the cable in the wrong orientation
  - Assumes nodes start at 0
follow_ups:
  - The cables are one-way. What changes?
  - Several extra cables were added. Find them all.
references:
  - title: Disjoint Set Union
    publisher: Algorithms for Competitive Programming
    url: https://cp-algorithms.com/data_structures/disjoint_set_union.html
    accessed: 2026-12-31
  - title: Disjoint-set data structure
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Disjoint-set_data_structure
    accessed: 2026-12-31
coding:
  signature: "redundantCable(cables: int[][]) -> int[]"
  todo: "Return the cable whose removal leaves a tree (the last such cable in the input)."
  examples:
    - { args: [[[1, 2], [1, 3], [2, 3]]], expected: [2, 3] }
    - { args: [[[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]], expected: [1, 4] }
  hidden:
    - { name: "loop of two", args: [[[1, 2], [2, 1]]], expected: [2, 1] }
    - { name: "triangle first", args: [[[2, 3], [1, 3], [1, 2]]], expected: [1, 2] }
    - { name: "loop at the end", args: [[[1, 2], [2, 3], [3, 4], [4, 2]]], expected: [4, 2] }
    - { name: "star plus one", args: [[[1, 2], [1, 3], [1, 4], [3, 4]]], expected: [3, 4] }
    - { args: [[[3, 4], [1, 2], [2, 4], [3, 5], [2, 5]]], expected: [2, 5] }
    - { name: "large network", args: [[[1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [1, 7], [1, 8], [4, 9], [5, 10], [6, 11], [9, 12], [6, 13], [3, 14], [2, 15], [15, 16], [16, 17], [12, 18], [1, 19], [12, 20], [6, 21], [3, 22], [5, 23], [6, 24], [22, 25], [10, 26], [4, 27], [24, 28], [21, 29], [21, 30], [11, 31], [15, 32], [5, 33], [26, 34], [26, 35], [22, 36], [28, 37], [14, 38], [31, 39], [30, 40], [11, 41], [9, 42], [35, 43], [24, 44], [44, 45], [45, 46], [2, 47], [31, 48], [30, 49], [49, 50], [17, 51], [51, 52], [32, 53], [2, 54], [53, 55], [8, 56], [2, 57], [7, 58], [50, 59], [17, 60], [30, 16], [22, 61], [4, 62], [15, 63], [62, 64], [27, 65], [51, 66], [19, 67], [45, 68], [54, 69], [34, 70], [42, 71], [17, 72], [14, 73], [22, 74], [14, 75], [38, 76], [60, 77], [65, 78], [41, 79], [64, 80], [71, 81], [65, 82], [32, 83], [68, 84], [34, 85], [75, 86], [64, 87], [30, 88], [43, 89], [62, 90], [33, 91], [14, 92], [41, 93], [14, 94], [10, 95], [47, 96], [73, 97], [30, 98], [59, 99], [56, 100], [67, 101], [23, 102], [16, 103], [70, 104], [81, 105], [43, 106], [50, 107], [39, 108], [26, 109], [3, 110], [5, 111], [44, 112], [97, 113], [113, 114], [20, 115], [113, 116], [60, 117], [76, 118], [71, 119], [85, 120], [87, 121], [112, 122], [37, 123], [56, 124], [44, 125], [119, 126], [1, 127], [65, 128], [52, 129], [62, 130], [97, 131], [62, 132], [127, 133], [43, 134], [29, 135], [59, 136], [90, 137], [11, 138], [102, 139], [62, 140], [105, 141], [83, 142], [125, 143], [114, 144], [112, 145], [37, 146], [44, 147], [25, 148], [67, 149], [124, 150], [33, 151], [133, 152], [115, 153], [148, 154], [27, 155], [3, 156], [27, 157], [66, 158], [2, 159], [3, 160], [43, 161], [84, 162], [43, 163], [3, 164], [67, 165], [113, 166], [7, 167], [14, 168], [141, 169], [86, 170], [9, 171], [16, 172], [12, 173], [156, 174], [132, 175], [117, 176], [41, 177], [54, 178], [61, 179], [57, 180], [36, 181], [117, 182], [24, 183], [153, 184], [99, 185], [178, 186], [139, 187], [51, 188], [56, 189], [103, 190], [60, 191], [130, 192], [51, 193], [130, 194], [144, 195], [36, 196], [193, 197], [86, 198], [102, 199], [29, 200], [174, 201], [80, 202], [61, 203], [144, 204], [85, 205], [32, 206], [86, 207], [50, 208], [34, 209], [147, 210], [153, 211], [81, 212], [115, 213], [148, 214], [80, 215], [137, 216], [132, 217], [216, 218], [212, 219], [83, 220], [110, 221], [173, 222], [77, 223], [149, 224], [190, 225], [89, 226], [151, 227], [15, 228], [147, 229], [39, 230], [42, 231], [215, 232], [113, 233], [39, 234], [167, 235], [143, 236], [215, 237], [32, 238], [5, 239], [41, 240], [183, 241], [229, 242], [241, 243], [154, 244], [119, 245], [145, 246], [22, 247], [18, 248], [189, 249], [81, 250]]], expected: [30, 16] }
  constraints:
    - "3 ≤ n ≤ 1000 machines (two in the smallest test)"
    - "Exactly one extra cable"
  hints:
    - "Add the cables one by one. When does a cable add nothing new?"
    - "A cable is redundant when its two machines are already connected. Union-find answers “already connected?” quickly."
    - "parent = list(range(n + 1)); for a, b in cables: ra, rb = find(a), find(b); if ra == rb: return [a, b]; parent[ra] = rb"
  complexity: { time: "O(n · α(n))", space: "O(n)" }
---
A network of n machines, numbered 1 to n, was a tree (connected, no loops); then one extra cable was added. Given the n cables, return one whose removal makes it a tree again; if several work, return the one that appears last in the input.

```
cables = [[1, 2], [1, 3], [2, 3]]
->  [2, 3]

cables = [[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]
->  [1, 4]
```
