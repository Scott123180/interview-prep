---
id: design-typeahead
title: Design typeahead search for a product catalog
category: system-design
subcategory: search
tracks: [ic]
levels: [senior, staff]
difficulty: medium
tags: [search, latency, ranking]
why_asked: Typeahead tests latency budgets, precomputation and ranking. It is one of the classic, frequently reported design prompts.
signals:
  - Clarifies what is suggested (queries, products, categories) and the latency budget
  - Builds a prefix index offline with precomputed top results per prefix
  - Ranks by popularity, availability and personalization, and explains it simply
  - Caches at the edge and debounces on the client
  - Updates the index for stock changes without full rebuilds
pitfalls:
  - Queries the main database on every keystroke
  - Ignores how suggestions get updated
follow_ups:
  - How do you handle typos?
  - A product sells out. How quickly does it disappear from suggestions?
  - How do you support a second language?
  - How would you measure whether suggestions are good?
references:
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
  - title: The System Design Primer
    author: Donne Martin
    publisher: GitHub
    url: https://github.com/donnemartin/system-design-primer
    accessed: 2026-12-31
---
Design the search-as-you-type box for an online store with 5 million products. Suggestions should appear within 100 ms of each keystroke and favor items that are popular and in stock.
