---
id: design-dau-pipeline
title: Design a daily active users pipeline
category: system-design
subcategory: data-pipelines
tracks: [ic]
levels: [senior, staff]
difficulty: medium
tags: [data-pipelines, batch, analytics]
signals:
  - "Defines \"active\" precisely and handles duplicate and late events"
  - "Lands raw events durably, then transforms them in stages: raw, cleaned, aggregated"
  - Picks a distinct-count method suited to the scale (exact by partition, or sketches) and explains the trade-off
  - Supports backfills and reprocessing for late data and bug fixes
  - Checks data quality and alerts before numbers reach dashboards
follow_ups:
  - How do you compute monthly actives without scanning 30 days every day?
  - A bug double-counted iOS users last week. How do you fix the numbers?
  - How do you count someone who changes country?
  - What happens if the pipeline misses the 8 a.m. deadline?
---
Product wants daily and monthly active users by country and platform, ready every morning by 8 a.m. Events arrive from the apps and the website at about 2 billion a day, and some arrive hours late. Design the pipeline.
