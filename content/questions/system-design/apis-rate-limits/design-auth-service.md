---
id: design-auth-service
title: Design login and sessions
category: system-design
subcategory: apis-rate-limits
tracks: [ic]
levels: [senior, staff, senior_staff]
difficulty: medium
tags: [authentication, sessions, security]
why_asked: Auth questions test security basics and trade-offs between stateful sessions and stateless tokens.
signals:
  - Stores passwords with a slow salted hash
  - Chooses sessions or tokens and explains revocation
  - Uses short-lived access tokens with refresh tokens
  - Protects against credential stuffing
pitfalls:
  - Long-lived tokens that cannot be revoked
  - Rolls their own cryptography
follow_ups:
  - How does sign out everywhere work?
  - How do you detect a stolen refresh token?
  - How would you add two-factor login?
references:
  - title: The System Design Primer
    author: Donne Martin
    publisher: GitHub
    url: https://github.com/donnemartin/system-design-primer
    accessed: 2026-12-31
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Design login, sessions and token refresh for a web and mobile product with 30 million users, including social sign-in and the ability to sign out everywhere.

Cover credentials storage, session or token design, and revocation.
