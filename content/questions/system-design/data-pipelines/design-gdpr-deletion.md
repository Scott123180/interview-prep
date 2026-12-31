---
id: design-gdpr-deletion
title: Design user data deletion across systems
category: system-design
subcategory: data-pipelines
tracks: [ic, em]
levels: [staff, senior_staff, senior_em, director, sr_director]
difficulty: hard
tags: [privacy, deletion, compliance]
why_asked: Privacy requirements touch every system. Interviewers look for a coordinated workflow, data mapping, verification and handling of backups and logs.
signals:
  - Maps where personal data lives
  - Coordinates deletion through events or a workflow with tracking
  - Handles backups, logs and analytics copies
  - Verifies and records completion
pitfalls:
  - Assumes deleting the main database row is enough
  - No way to prove deletion happened
follow_ups:
  - How do you handle backups you cannot edit?
  - What if a service is down when deletion runs?
  - How do you stop new systems from storing data untracked?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: Building Microservices
    author: Sam Newman
    publisher: O'Reilly Media
    year: 2021
---
When a user deletes their account, their personal data must be removed from every service, backup and analytics store within 30 days, with proof that it happened.

Design how deletion works across dozens of systems.
