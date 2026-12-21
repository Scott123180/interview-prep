---
id: design-job-scheduler
title: Design a background job scheduler
category: system-design
subcategory: messaging
tracks: [ic]
levels: [staff, senior_staff]
difficulty: hard
tags: [scheduling, queues, reliability]
signals:
  - "Defines the semantics: at-least-once, idempotent jobs, timeouts, retries"
  - Stores and finds due jobs efficiently, for example a time-bucketed index with leases
  - Uses worker leases and heartbeats to recover jobs from crashed workers
  - Isolates tenants with quotas and priority queues
  - "Builds in observability: history, metrics, alerts on stuck or failing jobs"
follow_ups:
  - How do you stop two workers from running the same job?
  - A recurring job takes longer than its interval. What happens?
  - How do you deploy new job code while jobs are running?
  - How would you give payments exactly-once effects?
---
Design a service that runs background jobs for the whole company: one-off jobs, delayed jobs ("run in two hours") and recurring jobs (cron schedules). Every job must run at least once, and teams want to see job history and retry failures themselves.
