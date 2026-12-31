---
id: design-alerting-oncall
title: Design alerting that people trust
category: system-design
subcategory: reliability-ops
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: medium
tags: [alerting, slos, on-call]
why_asked: Tests service level objectives, symptom-based alerting and the human side of on-call.
signals:
  - Defines service level objectives from the user's view
  - Alerts on symptoms and error budget burn, not causes
  - Separates pages from tickets
  - Reviews alerts regularly
pitfalls:
  - Alerts on every CPU spike
  - No owner for each alert
follow_ups:
  - How do you pick an SLO target?
  - What is a burn-rate alert?
  - How do you retire noisy alerts?
references:
  - title: Site Reliability Engineering
    author: Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy (eds.)
    publisher: O'Reilly Media
    year: 2016
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
Engineers ignore most alerts because they fire constantly. Design an alerting approach for a large service so that pages are rare and always mean action is needed.

Cover what to measure, how alerts are defined and how on-call gets paged.
