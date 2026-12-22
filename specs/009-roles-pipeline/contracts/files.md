# Files: Roles (009)

Library folder only (never `content/`). Unknown keys are ignored. Hidden files and folders are
skipped. The folder name is the role's id (`ENTITY_ID_PATTERN`).

## `roles/<slug>/role.yaml`

```yaml
company: Northwind Robotics            # required
title: Senior EM, Autonomy Platform    # required
track: em                              # em | ic, required
level_name: M2                         # the company's own level name; optional
level:                                 # the mapping on the app's scale; optional
  id: senior_em                        # a level id of the track in scale.yaml
  status: confirmed                    # suggested | confirmed
  set_by: ai                           # ai | you
  confidence: high                     # low | medium | high; optional
  rationale: Two teams of ~14 engineers through leads is Senior EM scope.   # optional
  evidence:                            # optional; each item names its source
    - { source: job_description, text: "Lead 2 teams, ~14 engineers" }
    - { source: level_name, text: "M2 is the second manager level" }
  for_level_name: M2                   # level_name when the suggestion was made; optional
  at: 2026-12-18T10:00:00.000Z         # when suggested (or set)
  confirmed_at: 2026-12-18T10:05:00.000Z   # optional; present when confirmed
suggestion:                            # newer AI suggestion awaiting confirmation (only while level is confirmed)
  id: director
  confidence: low
  rationale: ...
  evidence: [{ source: title, text: "..." }]
  for_level_name: M2
  at: 2026-12-19T09:00:00.000Z
stage: interviewing                    # researching | applied | screening | interviewing | offer | closed
applied: 2026-12-02                    # optional, YYYY-MM-DD
next: { date: 2027-01-14, label: Onsite }   # optional, set by hand
rounds:
  - { name: Recruiter screen, date: 2026-12-02, done: true }
  - { name: Onsite (5 rounds), date: 2027-01-14, done: false }
contacts:
  - { name: J. Okafor, relation: Recruiter, email: j.okafor@example.com }
links:
  - { label: Job posting, url: "https://example.com/jobs/123" }
job_description: |
  Lead two teams ...
notes: Referred by A. Chen.
lesson: Design deep dives need more depth.   # one line, mostly for closed roles
archived: false
created: 2026-12-01T09:00:00.000Z
updated: 2026-12-18T10:05:00.000Z
```

Evidence sources: `job_description`, `level_name`, `title`, `company_ladder` (general knowledge of
the company's published ladder). Validation errors name the file and the field path
(`level.evidence.0.source`).

## `roles/<slug>/timeline.jsonl`

One JSON object per line, appended by the app, never rewritten. Blank lines are ignored; a bad
line is skipped and reported as field `line <n>`.

```jsonl
{"at":"2026-12-01T09:00:00.000Z","kind":"created","stage":"researching"}
{"at":"2026-12-02T09:00:00.000Z","kind":"stage","from":"researching","to":"applied"}
{"at":"2026-12-12T18:00:00.000Z","kind":"note","text":"HM call: cares about on-call health"}
{"at":"2026-12-18T10:00:00.000Z","kind":"level-suggested","level":"senior_em","confidence":"high"}
{"at":"2026-12-18T10:05:00.000Z","kind":"level-confirmed","level":"senior_em","by":"ai"}
{"at":"2026-12-19T08:00:00.000Z","kind":"edited","fields":["rounds"]}
{"at":"2026-12-20T08:00:00.000Z","kind":"archived"}
{"at":"2026-12-21T08:00:00.000Z","kind":"restored"}
```

## Fixture library: `e2e/fixtures/library/roles/`

| Folder | Stage | Level |
|--------|-------|-------|
| `northwind-robotics-senior-em-autonomy-platform` | interviewing | M2 → senior_em confirmed (ai), rounds, contacts, JD |
| `kestrel-health-staff-software-engineer` | screening | L6 → staff confirmed (you) |
| `ferrous-pay-engineering-manager-payments` | applied | EM II → senior_em suggested (medium) |
| `quillmark-senior-em` | closed | lesson "Design deep dives" |

## Prompts: `prompts/calibration/`

- `system.md` (job `calibration`): how to map a company level onto the app scale, evidence rules,
  no invented facts about the person, answer only with the schema.
- `role.md` (job `calibration`), variables `company`, `title`, `track_name`, `level_name`,
  `job_description`, `levels`.
