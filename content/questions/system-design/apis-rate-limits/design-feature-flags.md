---
id: design-feature-flags
title: Design a feature flag service
category: system-design
subcategory: apis-rate-limits
tracks: [ic]
levels: [staff, senior_staff]
difficulty: medium
tags: [api, configuration, reliability]
signals:
  - Evaluates flags locally in an SDK from a cached rule set, keeping the service off the request path
  - Streams changes for fast kill switches, with polling as a fallback
  - Uses consistent bucketing for percentage rollouts
  - Chooses safe defaults when the flag service is unreachable
  - Adds an audit log, ownership and cleanup of stale flags
follow_ups:
  - How fast can a kill switch take effect, and what limits it?
  - How do the mobile apps get flags when offline?
  - How do you stop flags piling up forever?
  - How do you test a flag rule before rolling it out?
---
Design a feature flag service used by 200 backend services and the mobile apps. Teams need percentage rollouts, targeting by user attributes and an instant kill switch.
