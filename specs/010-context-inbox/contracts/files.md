# Files: Context inbox (010)

Library folder only. Hidden files and folders are skipped. Validation errors name the file and
the field (`suggestions.2.quote`).

## `inbox/<YYYY-MM-DD>-<slug>.md` (an item)

```markdown
---
title: "Re: Phone screen with Larkspur"
source: paste                      # paste | drop | watch
file_name: larkspur.eml            # drop and watch only
received: 2026-12-21T10:00:00.000Z
status: new                        # new | processed | dismissed
role: larkspur-systems-engineering-manager   # optional: the role the item is about
role_quote: "the Engineering Manager role at Larkspur"   # optional
extraction:                        # present once extracted
  at: 2026-12-21T10:01:00.000Z
  ai: { provider: claude, model: claude-opus-5-5, effort: low }
  summary: Recruiter email booking a phone screen.
  dropped: 1
suggestions:
  - { id: s1, kind: stage, quote: "move you to the screening stage", state: applied, change: c3, stage: screening }
  - { id: s2, kind: contact, quote: "Dana Ruiz, Recruiter", state: pending, name: Dana Ruiz, relation: Recruiter, email: dana@larkspur.example }
  - { id: s3, kind: round, quote: "phone screen on January 6", state: dismissed, name: Phone screen, date: 2027-01-06 }
  - id: s4
    kind: new-role
    quote: "Staff Software Engineer"
    state: pending
    company: Kestrel Health
    title: Staff Software Engineer
    track: ic
    level_name: L6
    job_description: true
  - id: s5
    kind: questions
    quote: "Tell me about a time you disagreed"
    state: imported
    collection: imported-larkspur-2026-12-21
    questions:
      - { text: Tell me about a time you disagreed with your manager., quote: "Tell me about a time you disagreed", category: behavioral, subcategory: conflict, tags: [] }
---
The item text, exactly as received (trimmed).
```

A top-level `.md` file whose front matter has a `received` key is an item. Every other supported
file at the top level (`.txt`, `.md`, `.eml`, `.pdf`) is picked up as a new item (source
`watch`) and its original moved to `inbox/done/<name>` (`-2`… before the extension on a
collision). Unsupported files are reported and left alone. `inbox/changes.jsonl` and folders are
skipped.

## `inbox/changes.jsonl` (the change log)

Append-only, one JSON object per line; bad lines are skipped and reported by number.

```jsonl
{"id":"c1","at":"2026-12-21T10:02:00.000Z","item":"2026-12-21-re-phone-screen","suggestion":"s1","role":"larkspur-systems-engineering-manager","type":"stage","summary":"Moved Larkspur Systems to Screening","before":"applied","after":"screening"}
{"id":"c2","at":"2026-12-21T10:03:00.000Z","item":"2026-12-21-re-phone-screen","suggestion":"s2","role":"larkspur-systems-engineering-manager","type":"contact","summary":"Added contact Dana Ruiz (Recruiter)","before":null,"after":{"name":"Dana Ruiz","relation":"Recruiter","email":"dana@larkspur.example"}}
{"id":"c3","at":"2026-12-21T10:04:00.000Z","undo":"c1"}
```

## Timeline additions (`roles/<slug>/timeline.jsonl`, 009)

```jsonl
{"at":"…","kind":"stage","from":"applied","to":"screening","via":"Re: Phone screen with Larkspur"}
{"at":"…","kind":"applied","text":"Contact added: Dana Ruiz (Recruiter)","via":"Re: Phone screen with Larkspur"}
{"at":"…","kind":"undone","text":"Undid: Moved Larkspur Systems to Screening","via":"Re: Phone screen with Larkspur"}
```

## Prompts: `prompts/extraction/`

- `inbox-system.md` (job `extraction`): what to extract, quote rules (copy words exactly), role
  matching only from the given list, new-role proposals only for job descriptions or a new
  company, dates as YYYY-MM-DD resolved against today, answer only with the schema.
- `inbox-item.md`, variables `title`, `source`, `today`, `roles`, `text`.
- `questions-system.md` (job `extraction`): pull interview questions out of pasted text, each
  with an exact quote, category and subcategory ids from the given taxonomy when clear.
- `questions-text.md`, variables `taxonomy`, `text`.

## Fixtures

- `e2e/fixtures/library/roles/larkspur-systems-engineering-manager/` (stage applied, track em).
- `e2e/fixtures/library/inbox/`: `2026-12-18-northwind-onsite-booked.md` (extracted, about
  Northwind, pending round/contact/note suggestions), `2026-12-19-kestrel-staff-swe.md` (watch
  source, not extracted), `2026-12-12-hm-call-notes.md` (processed); `changes.jsonl` with one
  applied note for Northwind.
