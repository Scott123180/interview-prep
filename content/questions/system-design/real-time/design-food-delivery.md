---
id: design-food-delivery
title: Design food delivery dispatch
category: system-design
subcategory: real-time
tracks: [ic, em]
levels: [staff, senior_staff, senior_em, director]
difficulty: hard
tags: [dispatch, eta, marketplace]
why_asked: A rich marketplace question that combines state machines, geospatial matching, prediction and real-time updates for three parties.
signals:
  - Models the order as a state machine shared by three parties
  - Assigns couriers using location, load and food readiness
  - Estimates ETAs and corrects them as conditions change
  - Streams live courier location to customers
pitfalls:
  - Assigns the nearest courier with no other factors
  - No plan for a courier who drops an order
follow_ups:
  - How do you batch two orders for one courier?
  - What happens at peak dinner time?
  - How do you measure dispatch quality?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
Design how a food delivery app assigns couriers to orders, predicts delivery times and keeps the customer, restaurant and courier updated in real time.

Cover order flow, courier assignment, ETAs and live tracking.
