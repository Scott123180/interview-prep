---
id: design-capacity-planning
title: Plan capacity for a big launch
category: system-design
subcategory: reliability-ops
tracks: [ic, em]
levels: [senior, staff, em, senior_em, director]
difficulty: easy
tags: [capacity, load-testing, launch]
why_asked: A practical question about forecasting, load testing and preparing graceful degradation.
signals:
  - Turns marketing estimates into request rates per component
  - Load tests realistic traffic patterns
  - Finds and fixes the first bottleneck
  - Prepares fallbacks such as feature shedding
pitfalls:
  - Assumes autoscaling solves everything
  - Tests only the web tier
follow_ups:
  - What usually breaks first?
  - What would you turn off under overload?
  - How do you avoid overspending afterwards?
references:
  - title: Site Reliability Engineering
    author: Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy (eds.)
    publisher: O'Reilly Media
    year: 2016
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
---
Marketing expects a launch to bring five times normal traffic for a week. How do you make sure the system holds up?

Cover estimating load, testing, scaling plans and fallbacks.
