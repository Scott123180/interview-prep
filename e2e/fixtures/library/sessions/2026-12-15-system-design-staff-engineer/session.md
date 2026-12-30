---
id: 2026-12-15-system-design-staff-engineer
started: 2026-12-15T15:00:00.000Z
ended: 2026-12-15T15:44:00.000Z
status: completed
type: system-design
level: staff
persona: staff-engineer
pushback: medium
feedback: end
length: { minutes: 45 }
source: { kind: question, question: design-photo-storage }
ai: { provider: claude, model: claude-opus-5-5, effort: low }
paused_ms: 0
questions: [design-photo-storage]
design:
  phase: wrap-up
  timeline:
    - { phase: requirements, at_ms: 0 }
    - { phase: estimates, at_ms: 362000 }
    - { phase: high-level, at_ms: 640000 }
    - { phase: api, at_ms: 1140000 }
    - { phase: deep-dive, at_ms: 1460000 }
    - { phase: wrap-up, at_ms: 2280000 }
  diagram: |-
    Components: Mobile app; Upload API; Object storage; Photo metadata DB; CDN
    Connections: Mobile app → Upload API; Upload API → Object storage; Upload API → Photo metadata DB; CDN → Mobile app
  snapshots:
    - answer: 3
      diagram: |-
        Components: Mobile app; Upload API; Object storage; Photo metadata DB; CDN
        Connections: Mobile app → Upload API; Upload API → Object storage; Upload API → Photo metadata DB; CDN → Mobile app
---
# System design mock interview

## Question 1 · Design photo storage for a family-sharing app

**Interviewer:** Let's design photo storage for a family-sharing app. Start with the requirements.

**You:** Families share albums from their phones. I'd plan for 10 million users uploading two photos a day, about 3 MB each.

**Interviewer (follow-up):** Good. What does that mean for storage and traffic?

**You:** That's 20 million uploads a day, around 230 a second with peaks near 700, and about 60 TB of new storage every day.

**Interviewer (follow-up):** I see a Mobile app, Upload API, Object storage, Photo metadata DB and CDN. How does an upload flow?

**You:** The app sends the photo to the upload API, which writes the bytes to object storage and the metadata row to the database. Thumbnails are served through the CDN.

**Interviewer (follow-up):** What happens when the metadata write fails after the bytes are stored?

**You:** I'd write metadata first as pending, then upload, then mark it complete, and sweep orphans nightly.

**Interviewer (follow-up):** Last question: what would you change with more time?

**You:** Add resumable uploads and a dedup step on a content hash.

## Closing

**Interviewer:** Thanks, that's our time. Nice work today.
