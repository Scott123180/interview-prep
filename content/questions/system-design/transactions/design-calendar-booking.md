---
id: design-calendar-booking
title: Design meeting scheduling
category: system-design
subcategory: transactions
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: medium
tags: [calendars, time-zones, conflicts]
why_asked: Tests time handling, conflict-free booking and syncing with external systems that can change underneath you.
signals:
  - Stores times in UTC with the user's zone for display
  - Prevents two people booking the same slot
  - Syncs with outside calendars and handles their changes
  - Handles daylight saving changes and recurring events
pitfalls:
  - Stores local times without a zone
  - Assumes the outside calendar never changes
follow_ups:
  - What if the outside calendar is briefly unreachable?
  - How do recurring meetings work?
  - How do you handle a daylight saving change?
references:
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Design a scheduling product where people share a booking link, others pick an open slot, and the meeting lands on both calendars without double booking, across time zones.

Cover availability, booking, time zones and syncing with outside calendars.
