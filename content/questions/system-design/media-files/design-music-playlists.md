---
id: design-music-playlists
title: Design a music streaming service
category: system-design
subcategory: media-files
tracks: [ic, em]
levels: [senior, em, senior_em, director]
difficulty: medium
tags: [audio, catalog, licensing]
why_asked: Combines media delivery with accurate counting for payouts and rights restrictions by country.
signals:
  - Serves audio through a CDN with caching of popular tracks
  - Encrypts offline downloads and handles expiry
  - Counts plays accurately for royalty payments
  - Enforces regional rights
pitfalls:
  - Ignores licensing rules by region
  - Approximate play counts used for payments
follow_ups:
  - How do you prefetch the next song?
  - How do offline plays get counted?
  - How do you remove a song from one country?
references:
  - title: System Design in a Hurry
    publisher: Hello Interview
    url: https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
    accessed: 2026-12-31
  - title: The System Design Primer
    author: Donne Martin
    publisher: GitHub
    url: https://github.com/donnemartin/system-design-primer
    accessed: 2026-12-31
---
Design a music app with a catalog of 80 million songs, personal playlists and offline downloads, serving 100 million monthly users.

Cover catalog storage, playback, offline downloads and play counts used to pay artists.
