---
id: design-distributed-tracing
title: Design distributed tracing
category: system-design
subcategory: data-pipelines
tracks: [ic, em]
levels: [staff, senior_staff, senior_em]
difficulty: hard
tags: [tracing, sampling, observability]
why_asked: Tracing tests propagation across many teams' code, sampling trade-offs and high-volume storage, a common observability topic.
signals:
  - Propagates trace context through every hop, including queues
  - Chooses head or tail sampling and explains what is kept
  - Stores spans by trace with time-based retention
  - Plans adoption across teams with shared libraries
pitfalls:
  - Keeps every span from every request
  - Ignores asynchronous hops such as queues
follow_ups:
  - How do you make sure slow and failed requests are kept?
  - How do you get every team to adopt it?
  - How do traces connect to logs and metrics?
references:
  - title: Site Reliability Engineering
    author: Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy (eds.)
    publisher: O'Reilly Media
    year: 2016
  - title: Building Microservices
    author: Sam Newman
    publisher: O'Reilly Media
    year: 2021
---
Requests pass through up to 40 services and engineers cannot tell where time goes. Design a tracing system that shows the path and timing of a request, at a cost the company can afford.

Cover context propagation, sampling, storage and the query experience.
