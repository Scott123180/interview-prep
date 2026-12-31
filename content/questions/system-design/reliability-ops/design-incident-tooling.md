---
id: design-incident-tooling
title: Design incident management tooling
category: system-design
subcategory: reliability-ops
tracks: [ic, em]
levels: [staff, senior_staff, senior_em, director]
difficulty: medium
tags: [incidents, tooling, communication]
why_asked: Tests designing for humans under stress and for independence from the systems that are failing.
signals:
  - Models incident roles and states
  - Integrates paging, chat and status pages
  - Keeps critical tooling independent of production
  - Captures a timeline for the review automatically
pitfalls:
  - Tooling runs on the same infrastructure that fails
  - No clear roles in the workflow
follow_ups:
  - What if chat is down during an incident?
  - How do you decide severity?
  - What data do reviews need?
references:
  - title: Site Reliability Engineering
    author: Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy (eds.)
    publisher: O'Reilly Media
    year: 2016
  - title: Accelerate
    author: Nicole Forsgren, Jez Humble and Gene Kim
    publisher: IT Revolution
    year: 2018
---
Design the tools your company uses during incidents: declaring an incident, paging responders, coordinating, updating the status page and writing the review afterwards.

Cover workflow, integrations and what keeps working when your own infrastructure is down.
