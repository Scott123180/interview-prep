---
id: coding-no-double-booking
title: Can one person attend every meeting?
category: coding
subcategory: intervals
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [intervals, sorting]
why_asked: "The entry point to interval problems: sort by start and compare neighbors. Interviewers check the touching-ends rule."
signals:
  - Sorts by start time and compares each meeting with the previous one
  - Treats a meeting ending at 10 and one starting at 10 as compatible, as stated
  - O(n log n) time
  - Handles zero or one meeting
pitfalls:
  - Compares every pair, O(n²)
  - Counts touching meetings as a conflict
  - Assumes the input is already sorted
follow_ups:
  - How many rooms are needed instead?
  - Return the first pair that conflicts.
references:
  - title: Interval scheduling
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Interval_scheduling
    accessed: 2026-12-31
  - title: "Engineering Manager Interview Guide: Process, Questions, and Top Tips"
    publisher: Aced (formerly Exponent)
    url: https://www.aced.io/blog/how-to-prepare-for-an-engineering-manager-interview
    accessed: 2026-12-31
coding:
  signature: "canAttendAll(meetings: int[][]) -> bool"
  todo: "Return true if no two meetings overlap (touching ends is fine)."
  examples:
    - { args: [[[0, 30], [5, 10], [15, 20]]], expected: false }
    - { args: [[[7, 10], [2, 4]]], expected: true }
  hidden:
    - { name: "no meetings", args: [[]], expected: true }
    - { name: "one meeting", args: [[[1, 5]]], expected: true }
    - { name: "touching", args: [[[1, 5], [5, 9]]], expected: true }
    - { name: "same start", args: [[[3, 4], [3, 8]]], expected: false }
    - { name: "nested", args: [[[1, 10], [2, 3]]], expected: false }
    - { args: [[[9, 12], [1, 3], [3, 6], [6, 9]]], expected: true }
    - { name: "long day", args: [[[36, 108], [214, 242], [279, 358], [375, 380], [385, 399], [428, 488], [737, 746], [748, 787], [908, 953], [961, 1043], [1129, 1143], [1302, 1305], [1371, 1469], [1506, 1615], [1664, 1748], [1819, 1850], [1891, 1939], [1950, 2005], [2027, 2036], [2063, 2150], [2193, 2227], [2238, 2395], [2407, 2439], [2521, 2594], [2642, 2673], [2741, 2844], [2936, 2963], [2964, 2973], [3035, 3044], [3087, 3105], [3170, 3192], [3252, 3303], [3482, 3492], [3522, 3525], [3607, 3733], [3792, 3907], [4119, 4135], [4399, 4415], [4490, 4495], [4546, 4571], [4592, 4782], [4794, 4814], [4823, 4848], [4860, 4868], [4881, 4885], [4886, 4920], [5041, 5052], [5187, 5205], [5220, 5276], [5314, 5327], [5386, 5431], [5508, 5605], [5612, 5630], [5681, 5698], [5705, 5837], [5861, 5942], [5984, 6021], [6103, 6235], [6246, 6270], [6272, 6492], [6558, 6593], [6599, 6658], [6662, 6729], [6734, 6777], [6802, 6807], [6845, 6937], [7041, 7118], [7169, 7228], [7287, 7420], [7480, 7573], [7695, 7737], [7981, 7989], [8039, 8092], [8131, 8167], [8294, 8325], [8383, 8454], [8456, 8486], [8492, 8501], [8533, 8556], [8586, 8593], [8629, 8642], [8765, 8864], [8967, 8998], [9038, 9066], [9088, 9212], [9217, 9267], [9288, 9307], [9362, 9371], [9434, 9460], [9607, 9679], [9683, 9704], [9738, 9806], [9851, 9870], [9920, 9930], [9944, 9978], [9979, 10050], [10070, 10126], [10193, 10226], [10260, 10274], [10438, 10466], [10473, 10505], [10506, 10526], [10589, 10623], [10670, 10706], [10736, 10776], [10800, 10810], [10850, 10878], [10925, 10936], [10938, 11035], [11159, 11206], [11284, 11332], [11346, 11442], [11494, 11567], [11573, 11615], [11653, 11683], [11714, 11719], [11775, 11786], [11804, 11851], [11935, 11952], [11972, 12050], [12056, 12075], [12121, 12122], [12270, 12274], [12285, 12324], [12436, 12454], [12500, 12549], [12611, 12693], [12741, 12767], [12769, 12922], [12945, 12962], [12996, 13127], [13138, 13168], [13190, 13277], [13321, 13378], [13382, 13401], [13413, 13432], [13501, 13664], [13721, 13806], [13848, 13893], [13931, 13945], [13976, 13991], [13995, 14156], [14189, 14243], [14351, 14356], [14370, 14446], [14492, 14501], [14560, 14586], [14622, 14684], [14880, 14914], [14925, 14944], [14953, 14989], [15115, 15266], [15267, 15365], [15366, 15379], [15390, 15493], [15504, 15522], [15539, 15625], [15680, 15719], [15735, 15764], [15795, 15813], [15866, 16220], [16263, 16401], [16524, 16559], [16573, 16633], [16661, 16664], [16673, 16737], [16817, 16835], [16851, 16910], [16944, 16970], [17060, 17177], [17184, 17273], [17335, 17349], [17392, 17443], [17556, 17563], [17651, 17690], [17739, 17771], [17883, 17894], [17909, 17925], [17926, 17987], [18031, 18121], [18137, 18220], [18304, 18338], [18390, 18400], [18544, 18584], [18623, 18634], [18686, 18734], [18738, 18788], [18854, 18948], [18963, 18997], [19104, 19110], [19137, 19164], [19178, 19276], [19346, 19358], [19595, 19612], [19661, 19668], [19752, 19864], [19913, 19946], [19947, 19955], [20025, 20145], [20177, 20212], [20248, 20253], [20256, 20301], [20383, 20494], [20527, 20587], [20626, 20746], [20770, 20786], [21063, 21070], [21186, 21200], [21310, 21322], [21337, 21366], [21425, 21447], [21489, 21500], [21692, 21772], [21876, 21926], [21956, 22009], [22062, 22102], [22103, 22106], [22177, 22218], [22227, 22241], [22300, 22351], [22392, 22514], [22548, 22557], [22630, 22660], [22683, 22764], [22824, 22826], [22863, 22978], [23091, 23150], [23206, 23221], [23230, 23256], [23329, 23351], [23384, 23430], [23575, 23577], [23579, 23609], [23658, 23689], [23699, 23723], [23729, 23738], [23756, 23783], [23811, 23978], [24024, 24038], [24096, 24111], [24200, 24228], [24233, 24259], [24279, 24307], [24358, 24383], [24408, 24454], [24516, 24618], [24645, 24656], [24716, 24751], [24822, 24898], [24957, 24974]]], expected: true }
  constraints:
    - "0 ≤ len(meetings) ≤ 10⁴"
    - "0 ≤ start < end ≤ 10⁶"
  hints:
    - "If the meetings were sorted by start time, which pairs would you need to compare?"
    - "Sort by start. Any conflict shows up between neighbors: a meeting that starts before the previous one ends."
    - "meetings.sort(); for a, b in zip(meetings, meetings[1:]): if b[0] < a[1]: return False; return True"
  complexity: { time: "O(n log n)", space: "O(1) besides sorting" }
---
Given meetings as [start, end] times in minutes, return whether one person can attend all of them. A meeting that ends at the same minute another starts does not conflict.

```
meetings = [[0, 30], [5, 10], [15, 20]]
->  false

meetings = [[7, 10], [2, 4]]
->  true
```
