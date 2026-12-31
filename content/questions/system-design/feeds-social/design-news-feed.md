---
id: design-news-feed
title: Design a social news feed
category: system-design
subcategory: feeds-social
tracks: [ic, em]
levels: [senior, staff, senior_staff, em, senior_em]
difficulty: medium
tags: [fan-out, timeline, caching]
why_asked: One of the most common design prompts. It centers on the fan-out on write versus fan-out on read trade-off and on handling celebrity accounts.
signals:
  - Compares fan-out on write and on read with numbers
  - Uses a hybrid approach for very large accounts
  - Caches precomputed feeds and pages with cursors
  - Separates candidate selection from ranking
pitfalls:
  - One approach for all accounts regardless of follower count
  - Offset pagination over a changing feed
follow_ups:
  - What happens when someone with 50 million followers posts?
  - How do you remove a deleted post from feeds?
  - How do inactive users' feeds get built?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
---
Design the home feed for a social app with 200 million daily users. People follow friends and pages; a few accounts have tens of millions of followers.

Cover how posts reach feeds, how the feed is stored and how it is ranked and paged.
