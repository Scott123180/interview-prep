---
id: coding-versioned-config-store
title: A config store you can read at any past time
category: coding
subcategory: data-structure-design
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [design, hashing, binary-search]
why_asked: "A time-keyed map: per-key lists sorted by time plus binary search, the core of versioned and snapshot stores."
signals:
  - Keeps, per key, a list of (time, value) in time order
  - Answers a read with a binary search for the latest time ≤ t
  - Notes that times arrive increasing, so appends keep order
  - O(1) set, O(log n) get
pitfalls:
  - Scans every version on each read
  - Returns a value set after the requested time
  - Returns null instead of "" for a missing key
follow_ups:
  - Times can arrive out of order.
  - Delete versions older than a cutoff.
references:
  - title: Binary search
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Binary_search
    accessed: 2026-12-31
  - title: Hash table
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Hash_table
    accessed: 2026-12-31
coding:
  signature: "runConfigStore(ops: string[], keys: string[], values: string[], times: int[]) -> string[]"
  todo: "Apply set/get operations; return the result of every get."
  examples:
    - { args: [["set", "get", "get", "set", "get", "get"], ["mode", "mode", "mode", "mode", "mode", "mode"], ["dark", "", "", "light", "", ""], [1, 1, 3, 4, 4, 5]], expected: ["dark", "dark", "light", "light"] }
  hidden:
    - { name: "before any set", args: [["set", "get"], ["k", "k"], ["v", ""], [5, 4]], expected: [""] }
    - { name: "unknown key", args: [["set", "get"], ["a", "b"], ["1", ""], [1, 1]], expected: [""] }
    - { name: "several keys", args: [["set", "set", "get", "get"], ["a", "b", "a", "b"], ["x", "y", "", ""], [1, 2, 2, 1]], expected: ["x", ""] }
    - { name: "exact time", args: [["set", "set", "get"], ["k", "k", "k"], ["old", "new", ""], [10, 20, 20]], expected: ["new"] }
    - { name: "between versions", args: [["set", "set", "get"], ["k", "k", "k"], ["old", "new", ""], [10, 20, 15]], expected: ["old"] }
    - { name: "long run", args: [["set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "set", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get", "get"], ["k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k0", "k1", "k2", "k3", "k4", "k5"], ["v0", "v1", "v2", "v3", "v4", "v5", "v6", "v7", "v8", "v9", "v10", "v11", "v12", "v13", "v14", "v15", "v16", "v17", "v18", "v19", "v20", "v21", "v22", "v23", "v24", "v25", "v26", "v27", "v28", "v29", "v30", "v31", "v32", "v33", "v34", "v35", "v36", "v37", "v38", "v39", "v40", "v41", "v42", "v43", "v44", "v45", "v46", "v47", "v48", "v49", "v50", "v51", "v52", "v53", "v54", "v55", "v56", "v57", "v58", "v59", "v60", "v61", "v62", "v63", "v64", "v65", "v66", "v67", "v68", "v69", "v70", "v71", "v72", "v73", "v74", "v75", "v76", "v77", "v78", "v79", "v80", "v81", "v82", "v83", "v84", "v85", "v86", "v87", "v88", "v89", "v90", "v91", "v92", "v93", "v94", "v95", "v96", "v97", "v98", "v99", "v100", "v101", "v102", "v103", "v104", "v105", "v106", "v107", "v108", "v109", "v110", "v111", "v112", "v113", "v114", "v115", "v116", "v117", "v118", "v119", "v120", "v121", "v122", "v123", "v124", "v125", "v126", "v127", "v128", "v129", "v130", "v131", "v132", "v133", "v134", "v135", "v136", "v137", "v138", "v139", "v140", "v141", "v142", "v143", "v144", "v145", "v146", "v147", "v148", "v149", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", ""], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 160, 92, 9, 118, 150, 38, 96, 106, 110, 153, 148, 72, 87, 39, 81, 92, 122, 5, 37, 155, 27, 96, 94, 101, 99, 92, 72, 67, 60, 98, 153, 83, 110, 137, 106, 74, 143, 39, 62, 61, 68, 34, 47, 107, 91, 146, 104, 5, 37, 159, 22, 50, 31, 109, 79, 86, 122, 100, 53, 26, 144, 149, 48, 139, 158, 86, 155, 68, 144, 28, 8, 103, 72, 134, 9, 57, 53, 1, 92, 19, 5, 106, 103, 80, 76, 133, 83, 89, 62, 118, 54, 7, 113, 4, 116, 132, 144, 48, 58, 6, 73, 115, 107, 60, 75, 67, 114, 30, 107, 121, 155, 79, 17, 10, 44, 155, 156, 155, 72, 147, 70, 119, 17, 143, 74, 150, 54, 15, 143, 21, 41, 146, 103, 44, 147, 98, 8, 95, 17, 102, 50, 6, 60, 141, 23, 76, 127, 34, 147, 72]], expected: ["v143", "v88", "v5", "v111", "v147", "v36", "v93", "v101", "v109", "v145", "v146", "v70", "v85", "v37", "v80", "v88", "v117", "", "v35", "v148", "v23", "v94", "v88", "v96", "v97", "v91", "v71", "v65", "v59", "v95", "v145", "v76", "v105", "v134", "v100", "v73", "v137", "v33", "v55", "v56", "v64", "v30", "v45", "v102", "v89", "v139", "v98", "v1", "v30", "v143", "v18", "v47", "v27", "v105", "v78", "v79", "v115", "v95", "v47", "v20", "v140", "v148", "v44", "v136", "v144", "v82", "v146", "v63", "v141", "v23", "v3", "v102", "v68", "v132", "v7", "v50", "v51", "", "v88", "v12", "", "v105", "v99", "v79", "v73", "v130", "v82", "v83", "v56", "v113", "v51", "v3", "v109", "", "v111", "v126", "v141", "v44", "v52", "v4", "v68", "v111", "v105", "v57", "v72", "v66", "v109", "v26", "v104", "v119", "v148", "v72", "v10", "v4", "v40", "v146", "v147", "v148", "v65", "v143", "v67", "v117", "v13", "v140", "v71", "v149", "v52", "v11", "v138", "v20", "v35", "v141", "v100", "v38", "v144", "v96", "v6", "v91", "v15", "v100", "v45", "v4", "v54", "v139", "v21", "v71", "v121", "v31", "v144", "v68"] }
  constraints:
    - "1 ≤ operations ≤ 3000"
    - "1 ≤ times[i] ≤ 10⁷ (0 allowed for gets)"
    - "Set times increase"
  hints:
    - "For one key, what do you need to find the right version quickly?"
    - "Keep, per key, the list of set times and values in order. A get is a binary search for the last time ≤ t."
    - "store = {}; for op, k, v, t: if op == \"set\": store.setdefault(k, ([], [])); times.append(t); vals.append(v); else: i = bisect_right(times, t) - 1; out.append(vals[i] if i >= 0 else \"\")"
  complexity: { time: "O(1) per set, O(log n) per get", space: "O(n)" }
---
Simulate a store where "set" saves values[i] for keys[i] at time times[i], and "get" returns the value of keys[i] that was set at the latest time not after times[i], or "" if there is none (values[i] is ignored for get). Times of set operations only increase. Return the results of the gets in order.

```
ops    = ["set", "get", "get", "set", "get", "get"]
keys   = ["mode", "mode", "mode", "mode", "mode", "mode"]
values = ["dark", "", "", "light", "", ""]
times  = [1, 1, 3, 4, 4, 5]
->  ["dark", "dark", "light", "light"]
```

In an interview this is usually a class; here the operations come as parallel lists.
