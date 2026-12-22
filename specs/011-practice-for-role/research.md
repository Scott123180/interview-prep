# Research: Practice for a role

## R1. Where themes live

- Decision: `roles/<slug>/themes.yaml`, owned by the roles module, returned inside `RoleDetail`.
- Rationale: themes are role data (constitution IV, one folder per role); a separate file keeps
  `role.yaml` hand-editable and lets themes be replaced without touching the role's fields.
- Alternatives: a `themes:` key in `role.yaml` (every role edit would round-trip AI output and
  quotes; `withEdit` would need to know about them); a cache outside the library (not a file of
  record).

## R2. When the job description "changes"

- Decision: store a fingerprint (first 16 hex of SHA-256 of the trimmed job description) in
  `themes.yaml`; the detail compares it to the current text and reports `themesStale`.
- Rationale: works for edits made in the app, from the inbox, and by hand; no hook into every
  writer.
- Alternatives: clearing themes on edit (loses confirmed themes silently, against VI); timestamps
  (a hand edit of another field would look like a change).

## R3. Theme score formula (FR-016, D-159)

```
fold(s)      = NFKC, lower case, punctuation and symbols → spaces, spaces collapsed
starts(h, p) = (" " + fold(h)).includes(" " + fold(p))           // p starts a word of h
phrases(t)   = [t.name, ...t.keywords]
match(q, t)  = 3 if some p in phrases(t), some tag g of q: starts(g, p)
               2 else if some p: starts(subcategory name + id + keywords of q, p)
               1 else if some p: starts(q.title + " " + q.text, p)
               0 otherwise
score(q)     = Σ over confirmed themes t of match(q, t)
order        = shuffle(candidates) then stable sort by (score desc, practiced asc)
```

- Rationale: deterministic, explainable, no AI; tags are the most deliberate signal, then the
  subcategory, then free text. The round's type already chooses the category (the type), so the
  round needs no extra weight.
- Alternatives: TF-IDF (opaque, overkill for hundreds of questions); AI ranking (the brief rules
  it out).

## R4. Round → type and persona (D-153, D-163)

- Decision: shared pure `roundType(name, categories)`: for each available category, its phrases
  are name, id (hyphens as spaces) and optional `rounds` words; the category whose phrase starts
  a word earliest in the round name wins; categories that are not available yet (M7/M8) are
  reported so the UI can say "Coming in M7" but are never preselected. `roundPersona` does the
  same over interviewer personas (name and `rounds`).
- Rationale: content is data; free-text rounds from the inbox ("Onsite: behavioral (values),
  people management…") map to the first type named.

## R5. Sending role context to the interviewer (D-161)

- Decision: a prompt file `interviewer/role-context.md` renders the block; `system.md` gets
  `{{role_context}}`. General renders `''`. Themes are listed as `- Name (keywords)`.
- Rationale: prompts are files; tests assert the system prompt sent to the fake provider holds the
  company and themes and not the job description, notes or contacts.

## R6. Timeline event on end (D-155, D-160)

- Decision: `createLiveSession` accepts `onEnded`, called once when the status leaves `active`
  (closing turn or End). The service records the event when the transcript has an answer. The
  roles module appends the line through its queue without rewriting `role.yaml`.
- Alternatives: writing from the route (misses closing turns that end the session); rewriting
  `role.yaml` (bumps `updated` for no change; fails when the role file is invalid).

## R7. History role names

- Decision: the history service takes `roles: Pick<RoleService, 'list'>` and maps slugs to
  company names per request (the role index is stat-cached, so this is cheap).

## R8. Prep tab recent sessions

- Decision: the roles web module calls `GET /api/history?role=<slug>` with the shared
  `HistoryListSchema` and shows the first five; no new endpoint.
