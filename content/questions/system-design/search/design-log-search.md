---
id: design-log-search
title: Design log search for engineers
category: system-design
subcategory: search
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: medium
tags: [logs, indexing, retention]
why_asked: Tests write-heavy ingestion, index cost trade-offs and tiered retention, all familiar to engineers who run services.
signals:
  - Buffers ingestion through a queue
  - Chooses what to index fully versus partially
  - Uses time-based partitioning and tiered storage
  - Controls cost with sampling or retention per service
pitfalls:
  - Indexes every field forever
  - No back-pressure when a service floods logs
follow_ups:
  - How do you stop one noisy service from hurting others?
  - How do you search logs older than 30 days?
  - How do you protect sensitive data in logs?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: Site Reliability Engineering
    author: Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy (eds.)
    publisher: O'Reilly Media
    year: 2016
---
Engineers need to search application logs from 2,000 services, about 10 TB a day, within seconds of the logs being written, and keep 30 days.

Design ingestion, indexing, retention and the query experience.
