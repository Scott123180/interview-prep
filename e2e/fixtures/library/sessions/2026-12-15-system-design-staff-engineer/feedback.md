---
session: 2026-12-15-system-design-staff-engineer
graded: 2026-12-15T15:50:00.000Z
level: { id: staff, name: Staff }
rubric: { id: system-design, name: System design }
ai: { provider: claude, model: claude-opus-5-5, effort: high }
signal: lean-hire
summary: Clear numbers and a sensible split of bytes and metadata. The API was thin and the data model came late.
dimensions:
  - { id: requirements, name: Requirements and scoping, score: 4, comment: Users, volume and photo size up front., evidence: ["10 million users uploading two photos a day"] }
  - { id: estimation, name: Estimation, score: 4, comment: Per-second and peak numbers with storage per day., evidence: ["around 230 a second with peaks near 700"] }
  - { id: api-data-model, name: API and data model, score: 2, comment: No endpoints or keys were named., evidence: [] }
  - { id: architecture, name: High-level architecture, score: 4, comment: Bytes and metadata split with a CDN for reads., evidence: ["writes the bytes to object storage and the metadata row to the database"] }
  - { id: deep-dive, name: Deep dive and trade-offs, score: 3, comment: A sound failure ordering; no alternatives weighed., evidence: ["I'd write metadata first as pending"] }
  - { id: scalability, name: Scalability and reliability, score: 3, comment: Orphan sweep is good; no partitioning or replication., evidence: [] }
  - { id: communication, name: Communication, score: 4, comment: Moved through the phases and summarized at the end., evidence: [] }
questions:
  - number: 1
    id: design-photo-storage
    title: Design photo storage for a family-sharing app
    score: 3
    comment: Strong numbers and a clean upload path. Name the endpoints and the metadata keys before the deep dive.
    strengths: [Estimates drove the design, Clear failure ordering]
    gaps: [No API, Data model never shown]
    highlights:
      - { quote: "around 230 a second with peaks near 700", kind: strong, note: "" }
    outline:
      - { label: Requirements, text: Families share albums; 10M users; 2 uploads a day; 3 MB photos }
      - { label: API, text: "[add: POST /photos, GET /albums/{id}/photos]" }
      - { label: Design, text: Upload API writes bytes to object storage and metadata to a database; CDN serves thumbnails }
design:
  phases:
    - { id: requirements, name: Requirements, budget: 300, used: 362, reached: true, comment: Clear users and volumes; a minute over. }
    - { id: estimates, name: Estimates, budget: 300, used: 278, reached: true, comment: Per-second and peak numbers from the requirements. }
    - { id: api, name: API, budget: 300, used: 320, reached: true, comment: Came after the design and stayed vague. }
    - { id: data-model, name: Data model, budget: 300, used: 0, reached: false, comment: "" }
    - { id: high-level, name: High-level design, budget: 600, used: 500, reached: true, comment: Clean split of bytes and metadata. }
    - { id: deep-dive, name: Deep dive, budget: 600, used: 820, reached: true, comment: Good failure ordering; ran long. }
    - { id: wrap-up, name: Wrap-up, budget: 300, used: 360, reached: true, comment: Resumable uploads and dedup are the right next steps. }
  comments:
    - The CDN arrow points to the app; show where the CDN reads from (object storage).
    - Add a queue for thumbnail generation between the upload API and storage.
    - Label the arrows with the request (upload, read) so the flow is clear.
next_steps:
  - Name two endpoints and the metadata keys before drawing.
  - Practice a deep dive on partitioning the metadata database.
quotes: { repaired: 0, dropped: 0 }
---
<!-- Generated from the front matter above, which is what the app reads. Edits below are not read back. -->
# Feedback report · System design mock

**Hiring signal:** Lean hire at Staff
