---
id: coding-cancel-fewest-reservations
title: Cancel the fewest reservations to remove every clash
category: coding
subcategory: intervals
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [intervals, greedy, sorting]
why_asked: "The interval-scheduling greedy: keep the reservation that ends first. Interviewers want the exchange argument, not just the code."
signals:
  - Sorts by end time and keeps every interval that starts at or after the last kept end
  - Answers n - kept
  - Explains why choosing the earliest end is safe
  - O(n log n)
pitfalls:
  - Sorts by start time and keeps long intervals
  - Counts touching intervals as clashes
follow_ups:
  - Each reservation has a value. Keep the most valuable set instead.
  - Return which reservations to cancel.
references:
  - title: Introduction to Algorithms, 4th edition
    author: Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein
    publisher: MIT Press
    year: 2022
  - title: Activity selection problem
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Activity_selection_problem
    accessed: 2026-12-31
coding:
  signature: "fewestCancellations(reservations: int[][]) -> int"
  todo: "Return the fewest reservations to cancel so none overlap."
  examples:
    - { args: [[[1, 2], [2, 3], [3, 4], [1, 3]]], expected: 1 }
    - { args: [[[1, 2], [1, 2], [1, 2]]], expected: 2 }
  hidden:
    - { name: "no reservations", args: [[]], expected: 0 }
    - { name: "no clashes", args: [[[1, 2], [2, 3]]], expected: 0 }
    - { name: "one long", args: [[[1, 100], [2, 3], [4, 5], [6, 7]]], expected: 1 }
    - { name: "nested", args: [[[1, 10], [2, 9], [3, 8]]], expected: 2 }
    - { name: "negative times", args: [[[-5, -1], [-3, 2], [0, 4]]], expected: 1 }
    - { args: [[[0, 2], [1, 3], [2, 4], [3, 5], [4, 6]]], expected: 2 }
    - { name: "long list", args: [[[305, 329], [212, 225], [441, 466], [193, 282], [227, 420], [461, 477], [205, 304], [10, 420], [130, 314], [9, 281], [285, 375], [50, 310], [103, 144], [46, 281], [181, 249], [12, 264], [89, 395], [378, 427], [246, 274], [388, 444], [242, 276], [94, 372], [26, 200], [148, 183], [74, 476], [37, 450], [300, 468], [207, 271], [399, 435], [290, 404], [231, 434], [45, 238], [212, 426], [29, 252], [413, 434], [50, 220], [205, 289], [193, 347], [184, 260], [319, 469], [152, 451], [122, 266], [144, 309], [239, 392], [46, 482], [7, 150], [21, 437], [219, 455], [108, 354], [261, 383], [278, 302], [99, 285], [136, 473], [231, 380], [110, 149], [143, 219], [2, 78], [72, 247], [73, 163], [273, 310], [55, 282], [46, 467], [370, 417], [18, 247], [44, 377], [339, 468], [334, 473], [342, 362], [24, 496], [37, 57], [130, 181], [210, 337], [263, 453], [135, 346], [76, 481], [299, 363], [73, 284], [14, 132], [230, 378], [116, 244], [5, 72], [307, 445], [143, 428], [63, 408], [115, 224], [181, 195], [330, 426], [19, 86], [183, 313], [188, 249], [49, 401], [238, 397], [61, 438], [21, 173], [78, 402], [426, 449], [165, 386], [314, 336], [176, 388], [202, 288], [211, 399], [23, 184], [9, 285], [358, 470], [30, 126], [122, 378], [84, 232], [80, 291], [148, 177], [76, 151], [27, 310], [32, 438], [263, 413], [30, 177], [114, 213], [41, 476], [44, 317], [307, 395], [122, 189], [133, 423], [278, 479], [178, 449], [59, 410], [29, 408], [162, 433], [158, 163], [77, 120], [5, 109], [302, 396], [205, 288], [348, 351], [243, 413], [120, 266], [39, 178], [95, 354], [173, 213], [383, 453], [351, 438], [166, 187], [277, 303], [325, 357], [419, 479], [78, 290], [62, 264], [126, 409], [96, 415], [296, 495], [228, 234], [112, 336], [242, 468], [110, 240], [234, 400], [81, 458], [95, 316], [258, 415], [5, 184], [352, 392], [296, 431], [179, 309], [90, 420], [157, 309], [149, 352], [322, 351], [202, 291], [292, 458], [5, 451], [196, 433], [56, 330], [128, 373], [279, 483], [97, 185], [126, 283], [212, 312], [146, 483], [77, 435], [237, 302], [53, 366], [293, 351], [56, 290], [31, 290], [183, 294], [220, 348], [232, 249], [250, 437], [102, 342], [462, 495], [261, 376], [161, 412], [219, 386], [21, 143], [326, 454], [318, 471], [352, 390], [68, 246], [47, 297], [80, 370], [64, 449], [2, 218], [328, 439], [26, 106]]], expected: 187 }
  constraints:
    - "0 ≤ len(reservations) ≤ 10⁵"
    - "start < end"
  hints:
    - "Instead of choosing what to cancel, choose the most reservations you can keep. Which one would you keep first?"
    - "Keep the reservation that ends first; it leaves the most room. Then repeatedly keep the next one that starts after the last kept end."
    - "rs.sort(key=end); kept = 0; last = -inf; for s, e in rs: if s >= last: kept += 1; last = e; return len(rs) - kept"
  complexity: { time: "O(n log n)", space: "O(1) besides sorting" }
---
A single court has reservations [start, end]. Return the fewest reservations to cancel so that the rest do not overlap. Touching ends do not overlap.

```
reservations = [[1, 2], [2, 3], [3, 4], [1, 3]]
->  1

reservations = [[1, 2], [1, 2], [1, 2]]
->  2
```
