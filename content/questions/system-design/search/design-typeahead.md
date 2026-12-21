---
id: design-typeahead
title: Design typeahead search for a product catalog
category: system-design
subcategory: search
tracks: [ic]
levels: [senior, staff]
difficulty: medium
tags: [search, latency, ranking]
signals:
  - Clarifies what is suggested (queries, products, categories) and the latency budget
  - Builds a prefix index offline with precomputed top results per prefix
  - Ranks by popularity, availability and personalization, and explains it simply
  - Caches at the edge and debounces on the client
  - Updates the index for stock changes without full rebuilds
follow_ups:
  - How do you handle typos?
  - A product sells out. How quickly does it disappear from suggestions?
  - How do you support a second language?
  - How would you measure whether suggestions are good?
---
Design the search-as-you-type box for an online store with 5 million products. Suggestions should appear within 100 ms of each keystroke and favor items that are popular and in stock.
