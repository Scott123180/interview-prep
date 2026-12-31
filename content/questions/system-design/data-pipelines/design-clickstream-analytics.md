---
id: design-clickstream-analytics
title: Design an ad click aggregator
category: system-design
subcategory: data-pipelines
tracks: [ic, em]
levels: [staff, senior_staff, em, senior_em]
difficulty: hard
tags: [streaming, aggregation, exactly-once]
why_asked: A frequently reported streaming question that tests windowed aggregation, late data, deduplication and reconciling streaming and batch results.
signals:
  - Ingests clicks into a durable log
  - Aggregates in time windows with handling for late events
  - Deduplicates clicks
  - Reconciles fast results with an exact batch job
  - Handles hot ads
pitfalls:
  - Updates a database counter per click
  - No reconciliation for billing
follow_ups:
  - How do you detect click fraud?
  - What if the streaming job falls behind?
  - How do you reprocess a day of data?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
Advertisers want click counts per ad per minute, with results visible within 30 seconds and exact numbers for billing at the end of each day. Peak traffic is 50,000 clicks per second.

Design the pipeline.
