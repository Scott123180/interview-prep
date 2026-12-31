---
id: design-document-conversion
title: Design a document conversion service
category: system-design
subcategory: media-files
tracks: [ic, em]
levels: [senior, staff, em]
difficulty: easy
tags: [workers, queues, isolation]
why_asked: Tests worker pools, isolation of untrusted input and fair sharing among callers.
signals:
  - Processes jobs asynchronously with status callbacks
  - Runs conversions in isolated sandboxes with limits
  - Shares capacity fairly between callers
  - Retries and dead-letters failed jobs
pitfalls:
  - Converts files inside the web server
  - No limits on file size or time
follow_ups:
  - How do you stop a malicious file from escaping?
  - How do you prioritize urgent conversions?
  - How do you scale workers with demand?
references:
  - title: The System Design Primer
    author: Donne Martin
    publisher: GitHub
    url: https://github.com/donnemartin/system-design-primer
    accessed: 2026-12-31
  - title: Building Microservices
    author: Sam Newman
    publisher: O'Reilly Media
    year: 2021
---
Other teams need to convert office documents to PDF and generate previews. Files can be large and some are malformed or malicious.

Design a shared conversion service.
