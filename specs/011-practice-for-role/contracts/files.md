# Files: Practice for a role (011)

## `roles/<slug>/themes.yaml` (library, written by the app; hand edits allowed)

```yaml
status: confirmed                      # suggested | confirmed
extracted_with: { provider: claude, model: claude-opus-5-5, effort: low }   # optional
extracted_at: 2026-12-19T10:00:00.000Z # optional
confirmed_at: 2026-12-19T10:02:00.000Z # optional; set by Confirm / Save
job_description_hash: 4f1c2a9be0d3c771 # optional; first 16 hex of SHA-256 of the trimmed JD
left_out: 0                            # optional; themes dropped (quote not found)
themes:                                # 1–8
  - name: Scaling teams
    keywords: [scaling, hiring, growth]
    quote: "Experience scaling teams and partnering with product is a must."
    set_by: ai                         # ai | you
  - name: On-call health
    keywords: [on-call, incident]
    set_by: you                        # no quote: added by you
```

Validation errors name the file and the field (`themes.0.keywords`). An invalid file is reported
on the Prep tab and treated as no themes.

## `sessions/<id>/session.md` front matter (006 format, two optional keys)

```yaml
role: northwind-robotics-senior-em-autonomy-platform   # optional
round: "Onsite: behavioral (values), people management" # optional
```

## `roles/<slug>/timeline.jsonl` — new kind

```jsonl
{"at":"2026-12-20T18:00:00.000Z","kind":"practiced","session":"2026-12-20-behavioral-hiring-manager","mock":"Behavioral","round":"Onsite"}
```

Shown as "Practiced Onsite (Behavioral mock)" or, without a round, "Practiced a Behavioral mock".

## Content: optional `rounds` words

`taxonomy.yaml` categories and `personas/*.md` front matter accept `rounds: [words]`. A word (like
a category's name and id, or a persona's name) matches a round when it starts a word of the round
name. Seeds:

| Category / persona | rounds |
|--------------------|--------|
| behavioral | behavioral, behavioural, values, culture, leadership principles |
| people-management | people management, people manager, management |
| system-design | system design, architecture, design |
| coding | coding, algorithms, programming, live code |
| open-ended | recruiter, phone screen, screen, intro, introduction, chat |
| friendly-recruiter | recruiter, phone screen |
| hiring-manager | hiring manager, manager |
| bar-raiser | bar raiser |
| staff-engineer | staff engineer, technical, design |

## Prompts

| File | Job | Variables |
|------|-----|-----------|
| `prompts/extraction/themes-system.md` | extraction | — |
| `prompts/extraction/themes-role.md` | extraction | company, title, job_description |
| `prompts/interviewer/role-context.md` | interviewer | company, title, company_level, level_name, themes, round |
| `prompts/interviewer/system.md` | interviewer | + role_context |

## Fixtures (E2E and screenshots)

- `e2e/fixtures/library/roles/northwind-robotics-senior-em-autonomy-platform/themes.yaml`
  (confirmed, four themes with quotes from its job description).
- `e2e/fixtures/library/sessions/2026-12-09-behavioral-hiring-manager/session.md` gains
  `role: northwind-…` and `round: Hiring manager`; the Northwind timeline gains its `practiced`
  line.
