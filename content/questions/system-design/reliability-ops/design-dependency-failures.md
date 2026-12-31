---
id: design-dependency-failures
title: Protect a service from failing dependencies
category: system-design
subcategory: reliability-ops
tracks: [ic]
levels: [senior, staff, senior_staff]
difficulty: medium
tags: [timeouts, circuit-breakers, degradation]
why_asked: Resilience patterns such as timeouts, retries with budgets, circuit breakers and graceful degradation are core senior knowledge.
signals:
  - Sets timeouts and retry budgets per dependency
  - Uses circuit breakers and bulkheads
  - Decides which dependencies are optional and degrades gracefully
  - Tests failures deliberately
pitfalls:
  - Retries aggressively and makes the outage worse
  - Treats every dependency as critical
follow_ups:
  - Which dependencies could checkout live without?
  - How do you choose timeout values?
  - How would you test this?
references:
  - title: Building Microservices
    author: Sam Newman
    publisher: O'Reilly Media
    year: 2021
  - title: Site Reliability Engineering
    author: Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy (eds.)
    publisher: O'Reilly Media
    year: 2016
---
Your checkout service calls eight other services. When any one of them slows down, checkout times out for everyone.

Redesign checkout to stay up when dependencies fail.
