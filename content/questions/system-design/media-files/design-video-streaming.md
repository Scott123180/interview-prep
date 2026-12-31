---
id: design-video-streaming
title: Design a video streaming service
category: system-design
subcategory: media-files
tracks: [ic, em]
levels: [senior, staff, senior_staff, em, senior_em]
difficulty: medium
tags: [video, cdn, transcoding]
why_asked: A classic, frequently reported prompt that tests media pipelines, adaptive bitrate streaming and CDN-heavy delivery.
signals:
  - Uploads in resumable chunks
  - Transcodes into several resolutions asynchronously
  - Serves segments through a CDN with adaptive bitrate
  - Separates metadata from video storage
  - Considers cost of storage and egress
pitfalls:
  - Streams from origin servers to every viewer
  - Transcodes synchronously during upload
follow_ups:
  - How do you handle a video that suddenly goes viral?
  - How do you cut storage costs for old videos?
  - How do you add live streaming?
references:
  - title: System Design Interview – An Insider's Guide
    author: Alex Xu
    year: 2020
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
---
Design a service where creators upload videos and viewers watch them on phones, laptops and TVs with smooth playback on varying networks.

Cover upload, transcoding, storage and delivery.
