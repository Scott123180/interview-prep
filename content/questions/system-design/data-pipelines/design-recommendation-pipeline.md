---
id: design-recommendation-pipeline
title: Design a batch recommendation pipeline
category: system-design
subcategory: data-pipelines
tracks: [ic]
levels: [staff, senior_staff, principal]
difficulty: hard
tags: [recommendations, batch, serving]
why_asked: Tests separating offline computation from online serving, feature freshness and fallbacks.
signals:
  - Separates offline training, candidate generation and online serving
  - Precomputes recommendations into a fast store
  - Handles new users and new products
  - Monitors quality and has a fallback
pitfalls:
  - Runs the model on every page view without a budget
  - No answer for users with no history
follow_ups:
  - How do you add real-time signals?
  - How do you know the new model is better?
  - What if the daily job fails?
references:
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
---
An online store wants personalized product recommendations on its home page for 40 million users. Models are retrained daily from purchase and browsing data.

Design the data flow from raw events to recommendations served within 50 ms.
