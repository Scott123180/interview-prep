---
id: design-metrics-monitoring
title: Design a metrics monitoring system
category: system-design
subcategory: data-pipelines
tracks: [ic, em]
levels: [senior, staff, senior_staff, em]
difficulty: medium
tags: [time-series, alerting, observability]
why_asked: Monitoring systems test write-heavy time-series design and reliable alerting, and the system must stay up when everything else is failing.
signals:
  - Chooses push or pull collection and explains why
  - Uses a time-series store with compression and downsampling
  - Evaluates alerts separately from dashboards
  - Keeps monitoring independent of what it monitors
  - Controls metric cardinality
pitfalls:
  - Ignores high-cardinality labels
  - Monitoring depends on the systems it monitors
follow_ups:
  - How do you avoid alert floods?
  - How long do you keep raw data?
  - Who monitors the monitoring?
references:
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
  - title: Site Reliability Engineering
    author: Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy (eds.)
    publisher: O'Reilly Media
    year: 2016
---
Design the system that collects metrics from 100,000 servers, stores them, draws dashboards and fires alerts within a minute of a problem.

Cover collection, time-series storage, downsampling and alert evaluation.
