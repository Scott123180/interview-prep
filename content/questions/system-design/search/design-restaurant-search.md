---
id: design-restaurant-search
title: Design nearby place search
category: system-design
subcategory: search
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: medium
tags: [geospatial, search, reviews]
why_asked: Combines geospatial indexing with text search and filters, a common practical pattern.
signals:
  - Chooses a geospatial index such as geohash, quadtree or a search engine's geo features
  - Combines text, filters and distance in one query plan
  - Handles dense cities versus sparse areas
  - Keeps ratings and opening hours fresh
pitfalls:
  - Computes distance to every restaurant per query
  - Ignores density differences
follow_ups:
  - How would you rank results?
  - How do you handle "open now" across time zones?
  - How do new reviews update ratings?
references:
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Design the search for a restaurant review app: people search by text and filters, such as cuisine or open now, within a distance of where they are.

Cover the data model, the geospatial index and how text and location filters combine.
