---
id: design-deployment-pipeline
title: Design safe deployments
category: system-design
subcategory: reliability-ops
tracks: [ic, em]
levels: [senior, staff, em, senior_em, director]
difficulty: medium
tags: [ci-cd, canary, rollback]
why_asked: Delivery and reliability meet in deployments. Interviewers look for progressive rollouts, automated checks and fast rollback.
signals:
  - Uses canary or staged rollouts
  - Compares canary health automatically against a baseline
  - Rolls back automatically on regression
  - Separates deploys from feature releases with flags
pitfalls:
  - Relies on manual testing before each deploy
  - Deploys everywhere at once
follow_ups:
  - How do you handle database changes in deploys?
  - What metrics decide a rollback?
  - How do you keep the pipeline fast?
references:
  - title: Accelerate
    author: Nicole Forsgren, Jez Humble and Gene Kim
    publisher: IT Revolution
    year: 2018
  - title: Site Reliability Engineering
    author: Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy (eds.)
    publisher: O'Reilly Media
    year: 2016
---
Teams deploy 300 times a day across 150 services, and a bad deploy recently took down checkout. Design a deployment system that catches bad changes before they hurt many users.

Cover the pipeline, progressive rollout and automatic rollback.
