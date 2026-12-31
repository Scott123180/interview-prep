---
id: design-content-moderation
title: Design a content moderation pipeline
category: system-design
subcategory: feeds-social
tracks: [ic, em]
levels: [staff, senior_staff, senior_em, director, sr_director]
difficulty: hard
tags: [moderation, trust-safety, workflows]
why_asked: Moderation combines pipelines, human workflows and policy trade-offs. Leaders are asked it to see how they balance speed, accuracy and reviewer wellbeing.
signals:
  - Runs fast checks before publishing and deeper checks after
  - Routes by confidence and severity to human queues
  - Supports appeals and audit trails
  - Feeds reviewer decisions back into training
pitfalls:
  - Only automated or only human review
  - No path for appeals
follow_ups:
  - What is published while a check runs?
  - How do you prioritize the review queue?
  - How do you protect reviewers?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
Users post text, images and video. Design the system that detects harmful content, routes uncertain cases to human reviewers and handles appeals.

Cover automated checks, the review workflow and how decisions feed back into the models.
