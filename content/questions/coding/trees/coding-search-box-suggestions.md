---
id: coding-search-box-suggestions
title: Suggestions while typing a product name
category: coding
subcategory: trees
tracks: [ic]
levels: [senior, staff, senior_staff, principal]
difficulty: medium
tags: [trie, sorting, binary-search, strings]
why_asked: An autocomplete problem with two clean solutions (a trie with top-3 lists, or sorting plus binary search), a good place to discuss trade-offs.
signals:
  - Sorts the products and binary searches each typed prefix
  - Or builds a trie storing up to three suggestions per node
  - Returns at most three, alphabetically
  - States the cost per keystroke
pitfalls:
  - Scans all products at every keystroke
  - Returns more than three or in the wrong order
  - Keeps searching after a prefix has no matches
follow_ups:
  - Rank suggestions by popularity instead.
  - Allow one typo in the prefix.
references:
  - title: Tech Interview Handbook
    author: Yangshun Tay
    publisher: GitHub
    url: https://github.com/yangshun/tech-interview-handbook
    accessed: 2026-12-31
  - title: Trie
    publisher: Wikipedia
    url: https://en.wikipedia.org/wiki/Trie
    accessed: 2026-12-31
coding:
  signature: "suggestions(products: string[], typed: string) -> string[][]"
  todo: "After each typed character, return up to three products with that prefix, alphabetically."
  examples:
    - { args: [["mobile", "mouse", "moneypot", "monitor", "mousepad"], "mouse"], expected: [["mobile", "moneypot", "monitor"], ["mobile", "moneypot", "monitor"], ["mouse", "mousepad"], ["mouse", "mousepad"], ["mouse", "mousepad"]] }
    - { args: [["havana"], "tatiana"], expected: [[], [], [], [], [], [], []] }
  hidden:
    - { name: "one letter", args: [["ant", "apple", "axe", "art"], "a"], expected: [["ant", "apple", "art"]] }
    - { name: "duplicates", args: [["bag", "bag", "bags"], "ba"], expected: [["bag", "bag", "bags"], ["bag", "bag", "bags"]] }
    - { name: "no products", args: [[], "ab"], expected: [[], []] }
    - { name: "prefix stops matching", args: [["cat", "car"], "cab"], expected: [["car", "cat"], ["car", "cat"], []] }
    - { name: "exact product", args: [["dept", "deploy", "depot", "dep"], "dep"], expected: [["dep", "deploy", "depot"], ["dep", "deploy", "depot"], ["dep", "deploy", "depot"]] }
    - { name: "many products", args: [["apper", "bater", "bats", "bater", "depter", "apply", "caters", "depot", "depoter", "deploys", "caters", "deploys", "apple", "bat", "app", "depoter", "bat", "bath", "depoter", "applys", "cats", "batcher", "batchs", "caters", "apts", "depoter", "deploys", "cats", "bats", "bath", "deploys", "apps", "batcher", "dept", "apter", "cater", "caters", "batchs", "dept", "depot", "cats", "apts", "apply", "appleer", "caters", "caterer", "cater", "bats", "cat", "apts", "apter", "bat", "caters", "batchs", "app", "batch", "apply", "appleer", "bath", "deploy", "apple", "apts", "apple", "bater", "depts", "caters", "batcher", "apter", "apps", "batcher", "batchs", "caters", "bater", "applys", "cater", "cater", "applyer", "app", "cater", "depots", "batcher", "cat", "caters", "cater", "deployer", "cats", "dept", "caters", "deploys", "apply", "deploys", "batcher", "depots", "batcher", "appleer", "cat", "applys", "cater", "depoter", "bath", "depots", "cater", "app", "apper", "deploy", "baths", "cat", "app", "cats", "app", "depts", "bats", "deploy", "bater", "cats", "depts", "bater", "bath", "depots", "apply", "deploy", "apple", "app", "batchs", "caterer", "bater", "bats", "batch", "apples", "baths", "depter", "depots", "appleer", "baths", "app", "apter", "depots", "apt", "baths", "cater", "batch", "batch", "caterer", "batch", "depots", "bats", "bat", "depots", "deploy", "deploys", "caterer", "apples", "bath", "applyer", "caterer", "apter", "apps", "app", "dept", "cat", "apps", "batchs", "cat", "cater", "bather", "apply", "depots", "bater", "depter", "batch", "apper", "cat", "deploys", "cater", "apper", "apt", "batcher", "caters", "bats", "bat", "depots", "applys", "depoter", "depts", "apples", "batch", "bat", "baths", "app", "apter", "apple", "apples", "depter", "depoter", "batch", "cats", "batch", "deploy", "bats", "depot", "caterer", "app", "apper", "apples", "apts", "depot", "batchs", "bat", "baths", "depots", "apper", "batchs", "baths", "bath", "depts", "cats", "apt", "apply", "bath", "depots", "deploy", "apper", "applyer", "bats", "bats", "batchs", "batcher", "cats", "caterer", "depots", "dept", "cats", "apples", "cat", "apter", "caterer", "app", "bather", "dept", "batchs", "deploys", "apts", "baths", "cater", "apples", "apps", "caterer", "deployer", "cater", "caters", "apt", "deployer", "batcher", "dept", "bater", "cater", "app", "apts", "batcher", "depots", "deploys", "apts", "depots", "apples", "apply", "batcher", "cats", "dept", "appleer", "depot", "bater", "caterer", "applys", "cater", "apt", "deploy", "cats", "depots", "batchs", "applyer", "bather", "deployer", "batcher", "applyer", "apt", "cater", "apply", "apper", "app", "apples", "batchs", "dept", "applys", "apple", "apply", "dept", "depot", "deploys", "batchs", "cat"], "dep"], expected: [["deploy", "deploy", "deploy"], ["deploy", "deploy", "deploy"], ["deploy", "deploy", "deploy"]] }
  constraints:
    - "0 ≤ len(products) ≤ 1000"
    - "1 ≤ len(typed) ≤ 1000"
    - "Lowercase letters"
  hints:
    - "If the products were sorted, where would all names starting with a prefix be?"
    - "Sort the products. For each prefix, binary search the first name ≥ prefix and take up to three names from there that start with the prefix."
    - "products.sort(); out = []; for i in range(1, len(typed) + 1): p = typed[:i]; j = bisect_left(products, p); out.append([w for w in products[j:j + 3] if w.startswith(p)]); return out"
  complexity: { time: "O(n log n + L log n) for L typed letters", space: "O(1) besides sorting and output" }
---
As a user types a search word letter by letter, the box shows up to three product names that start with what has been typed so far, in alphabetical order. Return the suggestions after each letter.

```
products = ["mobile", "mouse", "moneypot", "monitor", "mousepad"]
typed    = "mouse"
->  [["mobile", "moneypot", "monitor"], ["mobile", "moneypot", "monitor"], ["mouse", "mousepad"], ["mouse", "mousepad"], ["mouse", "mousepad"]]

products = ["havana"]
typed    = "tatiana"
->  [[], [], [], [], [], [], []]
```
