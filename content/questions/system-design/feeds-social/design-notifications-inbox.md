---
id: design-notifications-inbox
title: Design an in-app activity inbox
category: system-design
subcategory: feeds-social
tracks: [ic, em]
levels: [senior, em, senior_em, director]
difficulty: easy
tags: [inbox, aggregation, unread]
why_asked: A smaller feed-style problem that tests aggregation, unread state and read-heavy storage.
signals:
  - Stores events per recipient
  - Groups similar events at read or write time with a reason
  - Keeps unread counts cheap to read
  - Expires old events
pitfalls:
  - Recomputes groups from scratch on every open
  - No limit on stored events
follow_ups:
  - How do you mark everything as read?
  - What if the actor deletes their like?
  - How does this connect to push notifications?
references:
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
  - title: The System Design Primer
    author: Donne Martin
    publisher: GitHub
    url: https://github.com/donnemartin/system-design-primer
    accessed: 2026-12-31
---
Design the activity tab that shows people events like "Ana and 12 others liked your photo", with unread counts and grouping.

Cover how events are stored, grouped and marked as read.
