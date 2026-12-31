---
id: design-data-warehouse-ingest
title: Design ingestion into a data warehouse
category: system-design
subcategory: data-pipelines
tracks: [ic, em]
levels: [senior, staff, em, senior_em, director]
difficulty: medium
tags: [etl, change-data-capture, warehouse]
why_asked: Tests change data capture, schema drift and data quality, and how platform teams serve analysts.
signals:
  - Uses change data capture instead of heavy queries
  - Handles schema changes gracefully
  - Propagates deletes, including for privacy requests
  - Adds data quality checks and freshness monitoring
pitfalls:
  - Nightly full table dumps from production
  - Silently drops columns that change
follow_ups:
  - How do you handle a production schema change?
  - How do you know data is complete?
  - How do you remove a user's data everywhere?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: The System Design Primer
    author: Donne Martin
    publisher: GitHub
    url: https://github.com/donnemartin/system-design-primer
    accessed: 2026-12-31
---
Analysts need data from 30 production databases in the warehouse, no more than an hour old, without slowing the production systems.

Design the ingestion, including schema changes and deleted rows.
