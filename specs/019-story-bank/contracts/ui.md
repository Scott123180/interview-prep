# UI: Story bank (019)

## `/story-bank` (nav "Story bank")

- Heading "Story bank", "N stories", primary **New story**.
- Filters (a `search` landmark): Search stories (text), Competency (select), Track (All, EM, IC),
  Role (All roles, each role). Kept in the address (`?q=&competency=&track=&role=`).
- **Coverage** card (`region` "Coverage"): a table (caption "Stories by competency"), header row of
  competencies (values show the company under the name), one row per filtered story (title links to
  the story), cells "●" strong / "○" partial with screen-reader text "strong fit"/"partial fit", a
  "Coverage" row of counts. Below: "Missing: No story for X, …" and "Weak: only partial stories for Y"
  with a link "Ask the coach for prompts" (`/coach`). Empty bank: the table still lists the columns.
- **Stories** list (`list` "Stories"): title link, competencies names, "Last rehearsed: <date|never>",
  "Strength N/5", a "Draft" tag.
- No library: "Choose a library folder in Settings" link; issues listed with file and field.

## `/story-bank/new` and `/story-bank/:slug`

- Back link "← Story bank"; heading the title or "New story"; prefill note "From your answer in
  <session>" or "Draft from the inbox — Save marks it ready".
- Fields: Title; Situation, Task, Action, Result (textareas, labeled); Notes (optional);
  Competencies (fieldset per group with checkboxes); Tracks (EM, IC checkboxes); Roles (checkboxes);
  Metrics (textarea, one per line); Strength (select: Not rated, 1-5).
- Hint (live, `status`): "N words · aim for about 300 (two minutes)", "Missing: Result", "Add a
  number to the result or a metric".
- Actions: **Save story** (primary on new and drafts), Rehearse this story (primary on a saved story,
  disabled while there are unsaved changes), Delete (confirm). "Saved" status after a save.
- Story facts: "Last rehearsed: …", "Rehearsed N times · last score X", source.
- `?competency=<id>` preselects a competency on New story.

## Feedback report additions

- Each per-question review: **Save as story** link → `/story-bank/new?session=<id>&question=<n>`.
- Rehearsal panel (`region` "Story rehearsal") when the report has `story`: "Rehearsing: <title>"
  link to the story; "Key points" list with ✓ landed / ✗ missed / – not judged and notes; "Length:
  N words (aim for about 300)" or "M:SS spoken (aim for under 2:00)"; "Score N/5";
  **Set strength to N** button → "Strength set to N".

## Elsewhere

- Live screen: "Rehearsing: <title> · tell it in under two minutes" under the header.
- Question detail: "Stories that fit" card lists matches with "strong fit"/"partial" tags, each
  linking to the story; empty: "No story fits yet." + "New story" link.
- Inbox: story candidate rows read "Story: <title>" with competencies and the quote; after Apply,
  "Open in Story bank".
- Coach: "Story bank" checkbox enabled.
- Plan: story items show "Rehearse" (named story) or "Story bank".
- Picks: story pick Start goes to `start`.
