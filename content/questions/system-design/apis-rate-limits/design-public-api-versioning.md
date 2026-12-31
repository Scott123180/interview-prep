---
id: design-public-api-versioning
title: Design a versioning strategy for a public API
category: system-design
subcategory: apis-rate-limits
tracks: [ic, em]
levels: [staff, senior_staff, principal, senior_em, director]
difficulty: medium
tags: [api-design, versioning, deprecation]
why_asked: API evolution is a long-term commitment with real customer impact. Interviewers look for compatibility rules, communication and deprecation policy.
signals:
  - Distinguishes additive changes from breaking ones
  - Picks a versioning scheme and explains it
  - Measures usage of old versions
  - Communicates deprecation with timelines and help
pitfalls:
  - Breaks clients without notice
  - Supports every version forever
follow_ups:
  - How do you find who still uses an old version?
  - What if a big customer refuses to migrate?
  - How do you test compatibility?
references:
  - title: Building Microservices
    author: Sam Newman
    publisher: O'Reilly Media
    year: 2021
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Thousands of customers integrate with your public REST API. You need to make breaking changes to several resources over the next year.

Design how you version the API, roll out changes and retire old versions.
