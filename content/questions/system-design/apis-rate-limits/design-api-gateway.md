---
id: design-api-gateway
title: Design an API gateway
category: system-design
subcategory: apis-rate-limits
tracks: [ic, em]
levels: [senior, staff, senior_staff, em, senior_em]
difficulty: medium
tags: [gateway, authentication, routing]
why_asked: Gateways centralize cross-cutting concerns and are a common architecture discussion. Interviewers look at what belongs in the gateway and what does not.
signals:
  - Lists responsibilities and keeps business logic out
  - Handles authentication and passes identity downstream
  - Applies per-client limits
  - Scales horizontally and fails safely
  - Plans API versioning
pitfalls:
  - Puts business logic in the gateway
  - Single gateway instance
follow_ups:
  - How do you roll out a gateway config change safely?
  - When would you have separate gateways for partners and apps?
  - How do you trace a request through the gateway?
references:
  - title: Building Microservices
    author: Sam Newman
    publisher: O'Reilly Media
    year: 2021
  - title: The System Design Primer
    author: Donne Martin
    publisher: GitHub
    url: https://github.com/donnemartin/system-design-primer
    accessed: 2026-12-31
---
Your company exposes 40 internal services to mobile apps and partners. Design the API gateway that sits in front of them.

Cover routing, authentication, rate limiting, versioning and how the gateway avoids becoming a bottleneck.
