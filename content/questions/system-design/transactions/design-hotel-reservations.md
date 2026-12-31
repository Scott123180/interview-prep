---
id: design-hotel-reservations
title: Design hotel reservations
category: system-design
subcategory: transactions
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: medium
tags: [reservations, availability, overbooking]
why_asked: Tests modeling inventory by date, concurrency between channels and business rules such as overbooking.
signals:
  - Models inventory per room type per night
  - Prevents double booking across channels
  - Syncs availability to partners with clear ownership
  - Discusses overbooking as a business policy
pitfalls:
  - Models only individual rooms without dates
  - Ignores partner sync delays
follow_ups:
  - How do you handle a partner selling the last room at the same moment?
  - How do price changes work?
  - How do cancellations release inventory?
references:
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
---
Design reservations for a hotel chain with 5,000 hotels, where rooms are sold through your site and outside travel sites at the same time.

Cover availability, booking, cancellations and keeping partners in sync.
