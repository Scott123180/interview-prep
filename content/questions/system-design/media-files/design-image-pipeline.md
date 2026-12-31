---
id: design-image-pipeline
title: Design an image upload and resize pipeline
category: system-design
subcategory: media-files
tracks: [ic]
levels: [senior, staff]
difficulty: easy
tags: [images, async-processing, cdn]
why_asked: A compact media question that tests direct-to-storage uploads, asynchronous processing and serving through a CDN.
signals:
  - Uploads directly to object storage with signed URLs
  - Processes sizes asynchronously from a queue
  - Serves through a CDN with cache-friendly URLs
  - Scans uploads for safety
pitfalls:
  - Routes uploads through application servers
  - Resizes on every request without caching
follow_ups:
  - How do you add a new image size for existing photos?
  - What if processing fails?
  - How do you strip location data from photos?
references:
  - title: The System Design Primer
    author: Donne Martin
    publisher: GitHub
    url: https://github.com/donnemartin/system-design-primer
    accessed: 2026-12-31
  - title: "System Design Interview – An Insider's Guide: Volume 2"
    author: Alex Xu and Sahn Lam
    year: 2022
---
A marketplace lets sellers upload product photos, which must appear in several sizes on the site within a minute.

Design the upload and processing pipeline.
