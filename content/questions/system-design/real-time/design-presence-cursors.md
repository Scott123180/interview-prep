---
id: design-presence-cursors
title: Design live presence for a document editor
category: system-design
subcategory: real-time
tracks: [ic]
levels: [senior, staff]
difficulty: hard
tags: [real-time, websockets, presence]
signals:
  - Uses persistent connections and gets all viewers of a document onto one server or one pub/sub channel
  - Treats presence as short-lived state with heartbeats and expiry, not durable data
  - Throttles and batches cursor updates
  - Degrades gracefully for very large documents, for example a viewer count instead of every cursor
  - Handles reconnects and server failover
follow_ups:
  - How do you know someone has left if their laptop just closes?
  - What changes for the 2,000-viewer document?
  - How do you deploy a new version without dropping every connection?
  - How would you load-test this?
---
Design the presence feature for a collaborative document editor: show who is viewing a document and where their cursors are, updated within about 100 ms. Most documents have 1 to 10 viewers, but a company all-hands document may have 2,000.
