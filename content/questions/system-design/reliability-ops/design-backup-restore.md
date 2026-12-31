---
id: design-backup-restore
title: Design backups you can actually restore
category: system-design
subcategory: reliability-ops
tracks: [ic, em]
levels: [senior, staff, em, senior_em, director, sr_director]
difficulty: easy
tags: [backups, disaster-recovery, data-safety]
why_asked: Data safety is fundamental and often neglected. Interviewers look for recovery objectives, isolation of backups and regular restore testing.
signals:
  - Defines recovery point and recovery time targets
  - Keeps backups isolated from production credentials
  - Tests restores regularly and automatically
  - Supports point-in-time recovery for critical data
pitfalls:
  - Treats replication as a backup
  - Never tests a restore
follow_ups:
  - How do you restore one customer's data?
  - How do you protect backups from ransomware?
  - How long does a full restore take?
references:
  - title: Site Reliability Engineering
    author: Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy (eds.)
    publisher: O'Reilly Media
    year: 2016
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
---
A teammate accidentally deleted a production table and the last backup turned out to be unusable. Design a backup and restore approach so this cannot happen again.

Cover what is backed up, how often, where it is stored and how you prove restores work.
