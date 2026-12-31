---
id: design-photo-storage
title: Design photo storage for a family-sharing app
category: system-design
subcategory: storage
tracks: [ic, em]
levels: [senior, staff, em]
difficulty: medium
tags: [storage, object-storage, cdn, metadata]
why_asked: Storage questions test separating blobs from metadata, cost-aware tiering and handling flaky uploads at scale.
signals:
  - Estimates storage and request volume before choosing components
  - Separates photo bytes (object storage) from metadata (a database) and explains the access pattern of each
  - "Handles uploads over flaky mobile connections: resumable uploads, deduplication"
  - Makes thumbnails asynchronously and serves them from a CDN
  - Uses storage tiers for old originals, and covers privacy with album permissions and signed URLs
pitfalls:
  - Stores images in the relational database
  - Skips capacity estimates
follow_ups:
  - How do you handle the same photo uploaded twice?
  - Someone deletes a photo. What happens to the copies and thumbnails?
  - How would you change thumbnail sizes for photos already stored?
  - What breaks first at ten times the load?
references:
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
  - title: Designing Data-Intensive Applications
    author: Martin Kleppmann
    publisher: O'Reilly Media
    year: 2017
---
Design the storage backend for a family photo-sharing app. Families of up to 20 people share albums; people upload from their phones, scroll a timeline, and now and then download originals. Assume 10 million families, each adding a few hundred photos a year.

Cover how photos and their metadata are stored, how thumbnails are made, and how you keep costs down as the library grows.
