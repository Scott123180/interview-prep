---
id: design-web-crawler
title: Design a web crawler
category: system-design
subcategory: search
tracks: [ic, em]
levels: [senior, staff, senior_staff, em]
difficulty: medium
tags: [crawling, politeness, deduplication]
why_asked: A classic question about large-scale distributed work queues, politeness constraints and deduplication.
signals:
  - Designs a URL frontier with priorities and per-host queues
  - Respects robots rules and rate limits per site
  - Detects duplicate and near-duplicate content
  - Schedules revisits by change frequency
  - Avoids traps such as endless calendars
pitfalls:
  - One global queue with no politeness
  - No duplicate detection
follow_ups:
  - How do you detect crawler traps?
  - How do you prioritize which pages to crawl first?
  - How would you crawl pages that need JavaScript?
references:
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Design a crawler that fetches one billion pages a month for a search index, revisits pages that change often and respects site owners' rules.

Cover the URL frontier, politeness, deduplication and failure handling.
