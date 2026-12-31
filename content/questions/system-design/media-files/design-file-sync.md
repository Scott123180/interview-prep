---
id: design-file-sync
title: Design file sync across devices
category: system-design
subcategory: media-files
tracks: [ic, em]
levels: [staff, senior_staff, principal, senior_em]
difficulty: hard
tags: [sync, chunking, conflicts]
why_asked: File sync is a frequently reported question that tests chunking, deduplication, change notification and conflict handling.
signals:
  - Splits files into chunks and uploads only changed ones
  - Tracks versions with metadata separate from blobs
  - Notifies devices of changes efficiently
  - Handles conflicting edits visibly
pitfalls:
  - Uploads whole files on every change
  - Silently overwrites conflicting edits
follow_ups:
  - How do shared folder permissions work?
  - How do you deduplicate identical chunks safely?
  - How do you restore a deleted file?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
---
Design a file storage and sync product where people keep folders in sync across laptops and phones, share folders with others and edit offline.

Cover chunked upload, change detection, sync and conflicts.
