---
id: coding-split-log-into-sections
title: Cut a log into the most self-contained sections
category: coding
subcategory: greedy
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [greedy, strings, intervals]
why_asked: A greedy over last occurrences, really an interval-merging problem in disguise; it rewards spotting that link.
signals:
  - Records the last position of each character
  - Extends the current section to the farthest last position seen
  - Cuts when the index reaches that end
  - O(n) time
pitfalls:
  - Cuts as soon as a character repeats
  - Returns positions instead of sizes
follow_ups:
  - Return the sections themselves.
  - How is this related to merging intervals?
references:
  - title: Greedy algorithm
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Greedy_algorithm
    accessed: 2026-12-31
  - title: Interval scheduling
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Interval_scheduling
    accessed: 2026-12-31
coding:
  signature: "sectionSizes(log: string) -> int[]"
  todo: "Return the sizes of the most sections such that each letter appears in only one."
  examples:
    - { args: ["ababcbacadefegdehijhklij"], expected: [9, 7, 8] }
    - { args: ["eccbbbbdec"], expected: [10] }
  hidden:
    - { name: "one letter", args: ["a"], expected: [1] }
    - { name: "all distinct", args: ["abc"], expected: [1, 1, 1] }
    - { name: "all the same", args: ["aaaa"], expected: [4] }
    - { name: "nested", args: ["abccba"], expected: [6] }
    - { args: ["abacdd"], expected: [3, 1, 2] }
    - { name: "long log", args: ["eaheaedediegeagdcjccaeeabcceeaedijfjiibdhbdedhgadgegfedhbbbcafdhhbdgcebaaficajidgagaacabaghcgaibhdbhaiadjadjifjabcbbcjcjjgcfaidghiabeehdefedebhjehgjacbbhaacgjbejgiaahabgijcagiecefbdjiehdicahfhfaibbhiimkknnpmoknmnlpnmoppnkkpnkomppkknnooopmmkmnlnmpnomkppoklmkmmnmlmlkkmlollppoknlpkpnmlnlkkopkplmnpoopkpplkplklnpmknmnpkmlpplomnnmmoomoonkmlmomlmlpknlpnolpmnkookpknkmlllpmmmnonmlokkmlmnolklpkppppnppoooplllkppkpkklkmmnnkpmmpmmompmnpkknnlnnlpmmnkllmnnpkpknnoolkplpkkmlolponlppplkmlolmmkonkkllnmkklpnkknnlol"], expected: [200, 300] }
  constraints:
    - "1 ≤ len(log) ≤ 500"
    - "Lowercase letters"
  hints:
    - "A piece containing some letter must reach at least that letter’s last occurrence. How far must the first piece go?"
    - "Record each letter’s last index. Walk the string, extending the current piece to the largest last index seen; when you reach it, close the piece."
    - "last = {c: i for i, c in enumerate(s)}; out = []; start = end = 0; for i, c in enumerate(s): end = max(end, last[c]); if i == end: out.append(i - start + 1); start = i + 1; return out"
  complexity: { time: "O(n)", space: "O(1) for 26 letters" }
---
Split a string of lowercase letters into as many pieces as possible so that each letter appears in at most one piece. Return the sizes of the pieces in order.

```
log = "ababcbacadefegdehijhklij"
->  [9, 7, 8]

log = "eccbbbbdec"
->  [10]
```
