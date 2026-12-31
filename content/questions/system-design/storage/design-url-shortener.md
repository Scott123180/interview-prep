---
id: design-url-shortener
title: Design a URL shortener
category: system-design
subcategory: storage
tracks: [ic, em]
levels: [senior, staff, em, senior_em]
difficulty: easy
tags: [key-value, caching, id-generation]
why_asked: A classic warm-up that is still widely asked because it covers id generation, read-heavy caching, storage choice and analytics in a small space. Interviewers use it to see how you scope and estimate before designing.
signals:
  - Estimates reads, writes and storage before choosing components
  - Chooses an id scheme and explains collisions and predictability
  - Serves redirects from a cache with a clear eviction policy
  - Separates click analytics from the redirect path
  - Discusses custom aliases, expiry and abuse
pitfalls:
  - Jumps to a database choice without estimates
  - Writes analytics synchronously on every redirect
follow_ups:
  - How do you stop people guessing other short links?
  - How would you handle a link that goes viral?
  - What changes if links must expire?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
---
Design a service that turns long links into short ones, like a link shortener for marketing campaigns. Expect 100 million new links a month and about 100 times as many redirects as creations.

Cover how short codes are generated, how redirects stay fast, and how you would add click analytics.
