---
id: design-monolith-to-services
title: Breaking up a monolith
category: system-design
subcategory: deep-dive
tracks: [ic, em]
levels: [staff, senior_staff, principal, senior_em, director, sr_director]
difficulty: hard
tags: [microservices, migration, architecture]
why_asked: A very common architecture conversation. Interviewers look for whether you diagnose the real problem first and migrate incrementally rather than rewriting.
signals:
  - Diagnoses whether the problem is code, deploys or ownership
  - Considers a modular monolith as an option
  - Extracts pieces incrementally with clear boundaries
  - Handles data ownership and the costs of distribution
pitfalls:
  - Assumes microservices are always the answer
  - Proposes a big-bang rewrite
follow_ups:
  - How do you split the database?
  - What new problems do services bring?
  - How do you know it was worth it?
references:
  - title: Building Microservices
    author: Sam Newman
    publisher: O'Reilly Media
    year: 2021
  - title: Team Topologies
    author: Matthew Skelton and Manuel Pais
    publisher: IT Revolution
    year: 2019
---
Your company's main application is a large monolith and teams keep blocking each other. Would you split it into services? How would you decide what to extract first, and how would you do it safely?
