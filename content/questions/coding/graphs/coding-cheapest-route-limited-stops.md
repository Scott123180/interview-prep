---
id: coding-cheapest-route-limited-stops
title: Cheapest route with at most k stops
category: coding
subcategory: graphs
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: hard
tags: [graph, bellman-ford, shortest-path, dp]
why_asked: A shortest-path variant where plain Dijkstra fails; candidates must notice the stop limit and use bounded relaxation or a state-aware search.
signals:
  - Runs k + 1 rounds of Bellman-Ford relaxation using a copy of the previous round
  - Or searches with (cost, city, stops) states
  - Explains why plain Dijkstra on cost alone is wrong
  - O(k · E)
pitfalls:
  - Relaxes in place within a round, allowing more stops than k
  - Uses Dijkstra and discards cheaper routes that used more stops
  - Mixes up stops and flights
follow_ups:
  - Return the route itself.
  - Minimize stops first, then cost.
references:
  - title: Bellman–Ford algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Bellman%E2%80%93Ford_algorithm
    accessed: 2026-12-31
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
coding:
  signature: "cheapestRoute(cities: int, flights: int[][], source: int, destination: int, k: int) -> int"
  todo: "Return the cheapest price with at most k stops, or -1."
  examples:
    - { args: [4, [[0, 1, 100], [1, 2, 100], [2, 0, 100], [1, 3, 600], [2, 3, 200]], 0, 3, 1], expected: 700 }
    - { args: [3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 1], expected: 200 }
  hidden:
    - { name: "no stops allowed", args: [3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 0], expected: 500 }
    - { name: "unreachable", args: [3, [[0, 1, 5]], 0, 2, 2], expected: -1 }
    - { name: "cheap path too long", args: [4, [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 50]], 0, 3, 1], expected: 50 }
    - { name: "enough stops", args: [4, [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 50]], 0, 3, 2], expected: 3 }
    - { name: "a cycle does not help", args: [3, [[0, 1, 1], [1, 0, 1], [1, 2, 7]], 0, 2, 5], expected: 8 }
    - { name: "large network", args: [100, [[78, 77, 138], [94, 90, 862], [43, 98, 138], [54, 82, 402], [55, 65, 210], [46, 16, 208], [37, 34, 852], [48, 66, 812], [44, 8, 737], [36, 50, 405], [65, 22, 668], [42, 57, 13], [96, 66, 321], [36, 75, 153], [58, 95, 174], [48, 45, 100], [58, 6, 671], [3, 77, 12], [13, 85, 906], [81, 68, 690], [85, 74, 543], [94, 37, 106], [99, 34, 70], [56, 90, 298], [51, 11, 420], [26, 86, 813], [15, 58, 666], [58, 94, 152], [86, 89, 412], [49, 20, 10], [86, 27, 814], [61, 92, 13], [13, 74, 847], [84, 72, 737], [54, 27, 962], [8, 96, 664], [30, 78, 976], [43, 15, 330], [26, 9, 264], [37, 95, 641], [67, 74, 340], [15, 61, 407], [65, 68, 432], [57, 18, 335], [32, 82, 52], [68, 84, 567], [54, 54, 656], [35, 73, 704], [46, 79, 796], [96, 36, 931], [6, 16, 942], [40, 78, 785], [13, 64, 892], [16, 23, 239], [8, 99, 221], [49, 26, 997], [96, 75, 80], [4, 53, 790], [26, 54, 571], [94, 14, 247], [36, 30, 640], [10, 85, 111], [28, 99, 233], [18, 23, 903], [72, 98, 77], [4, 0, 746], [63, 53, 469], [99, 36, 171], [95, 13, 928], [65, 32, 526], [47, 64, 446], [53, 78, 408], [32, 14, 529], [71, 31, 318], [66, 74, 487], [55, 63, 260], [36, 54, 206], [7, 36, 258], [33, 22, 991], [83, 42, 876], [93, 46, 648], [26, 7, 604], [75, 62, 826], [46, 56, 495], [36, 21, 962], [82, 37, 546], [34, 96, 327], [16, 79, 177], [33, 3, 813], [6, 28, 523], [90, 45, 401], [60, 67, 550], [61, 23, 765], [20, 18, 459], [5, 97, 126], [87, 32, 781], [49, 70, 831], [43, 3, 229], [33, 56, 477], [75, 31, 599], [65, 84, 238], [7, 71, 268], [49, 28, 187], [13, 13, 522], [73, 40, 637], [32, 9, 409], [99, 88, 412], [52, 64, 966], [50, 41, 324], [74, 16, 811], [37, 71, 665], [53, 83, 155], [63, 63, 142], [70, 70, 220], [70, 0, 761], [70, 64, 261], [45, 79, 312], [80, 53, 317], [74, 54, 726], [79, 5, 994], [80, 1, 213], [36, 34, 676], [56, 26, 968], [52, 46, 539], [43, 6, 606], [68, 74, 720], [95, 51, 133], [99, 88, 588], [56, 46, 258], [13, 8, 860], [21, 28, 990], [90, 8, 933], [5, 58, 796], [2, 66, 85], [41, 49, 2], [17, 14, 935], [32, 73, 50], [56, 52, 18], [24, 0, 435], [87, 32, 674], [55, 24, 991], [11, 64, 260], [69, 57, 441], [55, 5, 307], [76, 64, 249], [79, 48, 48], [40, 88, 961], [46, 86, 164], [92, 70, 791], [93, 54, 148], [17, 54, 5], [89, 41, 793], [67, 56, 323], [94, 32, 358], [46, 48, 197], [53, 35, 363], [51, 41, 881], [72, 1, 646], [90, 96, 161], [82, 58, 903], [28, 81, 779], [86, 10, 272], [16, 43, 596], [60, 60, 435], [64, 99, 173], [7, 85, 647], [57, 57, 829], [39, 17, 217], [19, 82, 133], [49, 27, 919], [23, 68, 531], [23, 35, 839], [27, 6, 234], [7, 41, 628], [73, 34, 262], [35, 96, 956], [57, 35, 309], [28, 24, 640], [55, 90, 605], [17, 20, 547], [99, 95, 694], [50, 93, 766], [66, 26, 695], [91, 19, 236], [74, 98, 470], [92, 9, 83], [78, 64, 154], [21, 64, 607], [97, 60, 27], [71, 44, 883], [3, 99, 816], [95, 41, 93], [36, 96, 207], [32, 75, 361], [53, 13, 634], [71, 55, 442], [47, 61, 167], [39, 58, 687], [31, 0, 995], [41, 9, 698]], 0, 99, 4], expected: -1 }
  constraints:
    - "2 ≤ cities ≤ 100"
    - "0 ≤ len(flights) ≤ 5000"
    - "0 ≤ k < cities"
    - "source ≠ destination"
  hints:
    - "A cheaper route may need more stops than allowed. Why does that break the usual shortest-path algorithm?"
    - "Track the cheapest price to each city using at most i flights. Each round extends every route by one flight; do k + 1 rounds."
    - "price = [inf] * n; price[source] = 0; for _ in range(k + 1): nxt = price[:]; for u, v, p in flights: if price[u] + p < nxt[v]: nxt[v] = price[u] + p; price = nxt; return price[destination] if finite else -1"
    - "Copying the array each round matters: relaxing in place could use several flights in one round."
  complexity: { time: "O(k · E)", space: "O(V)" }
---
Cities are numbered 0 to cities - 1, and flights [from, to, price] go one way. Return the cheapest price from source to destination using at most k stops in between (so at most k + 1 flights), or -1 if there is no such route.

```
cities      = 4
flights     = [[0, 1, 100], [1, 2, 100], [2, 0, 100], [1, 3, 600], [2, 3, 200]]
source      = 0
destination = 3
k           = 1
->  700

cities      = 3
flights     = [[0, 1, 100], [1, 2, 100], [0, 2, 500]]
source      = 0
destination = 2
k           = 1
->  200
```
