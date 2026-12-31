---
id: design-ride-matching
title: Design ride matching for a ride-sharing app
category: system-design
subcategory: real-time
tracks: [ic, em]
levels: [staff, senior_staff, principal, senior_em]
difficulty: hard
tags: [geospatial, matching, location-updates]
why_asked: A popular real-time and geospatial prompt that tests high write rates, spatial indexing and consistent assignment under contention.
signals:
  - Estimates location update volume
  - Uses a spatial index such as geohash cells
  - Prevents two riders getting the same driver
  - Handles timeouts and reassignment
  - Keeps hot location data in memory with a durable trail
pitfalls:
  - Stores every location update in a relational database row
  - Ignores concurrency between matches
follow_ups:
  - How do you handle a stadium emptying at once?
  - How would you add surge pricing?
  - What if a region's servers fail?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
Design the system that matches riders with nearby drivers. Drivers send their location every few seconds; riders expect a match within seconds.

Cover location updates, finding nearby drivers, the matching decision and what happens when a driver does not accept.
