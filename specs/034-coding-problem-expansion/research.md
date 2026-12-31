# Research: Coding problem expansion

## R1 Sources (web pages read 2026-12-31)

Only themes and pattern names were used, never text, examples or tests.

| Key | Source | Used for |
|-----|--------|----------|
| yegge | "Get that job at Google", Steve Yegge, 2008 (steve-yegge.blogspot.com) | hash tables, trees and tries, graphs, sorting and Big-O as the core interview topics, and why |
| spolsky | "The Guerrilla Guide to Interviewing (version 3.0)", Joel Spolsky, 2006 (joelonsoftware.com) | pointers and recursion (linked lists, trees) test holding several levels of abstraction |
| atwood | "Why Can't Programmers.. Program?", Jeff Atwood, 2007 (blog.codinghorror.com) | simple screening problems that filter for basic fluency (easy and EM problems) |
| hello-code | "Data Structures and Algorithms Introduction", Hello Interview | the pattern list: two pointers, sliding window, intervals, stack, linked list, binary search, heap, DFS, BFS, backtracking, graphs, DP, greedy, trie, prefix sum, matrices |
| tih | "Tech Interview Handbook", Yangshun Tay (GitHub) | topic cheatsheets and study plans by pattern |
| aced-em | "Engineering Manager Interview Guide", Aced (formerly Exponent) | EM coding rounds: medium at most, data structures, basic graph traversal, process and code quality over speed |
| cp-dsu | "Disjoint Set Union", Algorithms for Competitive Programming (cp-algorithms.com) | union-find with path compression and union by size |
| wiki-* | Wikipedia articles, checked to exist on 2026-12-31: maximum subarray, cycle detection, topological sorting, Dijkstra, trie, cache replacement policies, Boyer–Moore majority vote, Dutch national flag, binary search, interval scheduling, knapsack, LCS, Levenshtein distance, disjoint-set, backtracking, heap, Hamming weight, prefix sum, BFS, DFS, hash table, linked list, BST, greedy, DP, stack, LIS, bit manipulation, quickselect, tree traversal, Rabin–Karp, Euclidean algorithm, sieve, exponentiation by squaring, flood fill, Kruskal, token bucket, bipartite graph, subset sum, eight queens, change-making, reservoir sampling, Bellman–Ford, LCA, merge algorithm, activity selection | the named algorithm behind a problem |

Books, cited by title, author and year (never quoted): Cracking the Coding Interview, 6th ed.
(McDowell, 2015); Beyond Cracking the Coding Interview (McDowell, Mroczka, Lerner, Mamano, 2025);
Elements of Programming Interviews in Python (Aziz, Lee, Prakash, 2018); The Algorithm Design
Manual, 3rd ed. (Skiena, 2020); Introduction to Algorithms, 4th ed. (Cormen, Leiserson, Rivest,
Stein, 2022); Programming Pearls, 2nd ed. (Bentley, 1999); Algorithms, 4th ed. (Sedgewick, Wayne,
2011); Hacker's Delight, 2nd ed. (Warren, 2012).

Not cited: problem-site problem numbers or pages (guidance), pages that refused automated reading
(techinterviewhandbook.org returned 403, so the GitHub repository is cited), and pages that did
not say what a search snippet claimed.

## R2 Pattern catalog and taxonomy (D-531)

- Decision: 15 coding subcategories. The Hello Interview list, the Tech Interview Handbook topics
  and Yegge's list agree on the families; we merge the small ones (tries into trees, union-find
  and topological sort into graphs, prefix sums and hashing into arrays & strings) so every chip
  holds at least 4 problems.
- Target spread for ~120 new problems: arrays & strings 14, two pointers & sliding window 10,
  stacks & queues 8, binary search 8, intervals 5, heaps 7, linked lists 8, trees 14, graphs 14,
  backtracking 7, greedy 6, DP 13, bits & math 6, design 6.

## R3 Node types (D-532, D-536)

- Decision: `ListNode` and `TreeNode` of ints with `val`/`next` and `val`/`left`/`right`, usable
  as `T` or `T[]` only. Arrays in tests: list values; tree in level order with null for missing
  children (the format interview tools and textbooks use for printing trees), trailing nulls
  trimmed on output. `[]` is no node.
- Dynamic languages cannot see the signature, so the runner sends the parameter types; the
  harness builds nodes only where the signature says so. Output needs no type: the harness
  recognizes its own node classes. A `null` result where the signature says node is read as `[]`
  in the server, so Python's `None`, Go's `nil` and Java's `null` all compare equal.
- Cycle and size guard: serialization stops after 100,000 nodes and reports the test as failed.
- Alternatives: arrays only (rejected: loses pointer work); maps of nodes or nested lists of
  nodes (rejected: no common problem needs them; more glue per language).

## R4 Design problems (FR-011)

- Decision: express LRU cache, min stack, time-keyed store, hit counter, and similar as one
  function over `ops: string[]` and `args: int[][]` (or strings) returning the query results;
  the statement says the person may write a class inside and drive it. Class-call harnesses are
  out of scope.

## R5 Correctness and speed (D-534)

- Authoring: a scratch generator runs each Python reference over every test to fill expected
  values and asserts the hand-checked example answers; tests are invented data (small edge cases
  plus a few larger generated inputs with fixed seeds).
- Suite: one Python container run per problem (~0.65 s each, 5 concurrent) ≈ 17 s; node types in
  7 languages ≈ 4 problems × 7 × 2 + 7 cycle runs; measured at implementation.
- `coding:verify`: ~130 × 7 starters + 130 references ≈ 1,040 runs, 6 at a time; measured at
  implementation.
