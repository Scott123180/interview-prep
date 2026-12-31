---
id: design-top-k-trending
title: Design trending topics
category: system-design
subcategory: feeds-social
tracks: [ic, em]
levels: [staff, senior_staff, em, senior_em]
difficulty: hard
tags: [top-k, streaming, approximation]
why_asked: A frequently reported question about top-k over streams, which tests approximation, windowing and sharded aggregation.
signals:
  - Uses windowed counts and defines trending versus popular
  - Shards counting and merges partial top-k lists
  - Considers approximate structures such as count-min sketches
  - Filters spam and manipulation
pitfalls:
  - Exact counts for every tag in one database
  - Confuses all-time popular with trending now
follow_ups:
  - How do you make trending different from simply popular?
  - How do you stop bots from manipulating it?
  - How do you add per-city trends?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
Show the top 10 trending hashtags globally and per country, updated every minute, from a stream of 500,000 posts per second.

Design the counting and ranking pipeline.
