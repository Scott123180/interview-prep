# M6 review: research and stories

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173.

1. **Role → Research.** Press **Research this company**. It never runs on its own.
   - Claude searches and reads the web. This is the only AI job with web tools.
   - It sends only the company, role title, level and job description text.
   - You get a brief in five sections. Every claim has a numbered source link and a date, and
     the brief shows how old it is.
   - The brief is saved as `roles/<slug>/research/<date>-brief.md`.
2. **Accept or dismiss what research found.** Every choice can be undone.
   - **Company values** add a "Company values" dimension to grading for that role, and the report
     names the values used.
   - **An interviewer persona** is offered in Practice for that role.
   - **Reported questions** go through the import review into "Reported: <Company>", marked
     **Unverified** with a source link.
   - **Level and process hints** are shown next to Level and Rounds, and never applied.
3. **Story bank.** STAR stories live as `stories/<slug>.md`, with search and filters.
   - The **coverage matrix** maps competencies, including your roles' company values, against
     stories and marks Missing and Weak.
   - The editor gives length and clarity hints.
4. **Where stories come from:**
   - **Save as story** on a feedback answer, prefilled from what you said, with no AI call.
   - Inbox **story candidates**, which you apply as drafts and can undo.
5. **Rehearse this story.** A one-question mock, typed or spoken. The report shows which key
   points landed, offers **Set strength**, and updates the last-rehearsed date.
6. **Elsewhere:**
   - Question detail shows **Stories that fit**.
   - The coach's Story bank toggle works.
   - Plan story items link to their story.
   - The coach's pick suggests stale stories and coverage gaps.

## Screenshots

In `docs/milestones/M6/`:

- [Research tab](M6/33-role-research.png)
- [Story bank and matrix](M6/34-story-bank-matrix.png)
- [Story editor](M6/35-story-editor.png)
- [Story rehearsal](M6/36-story-rehearsal.png)

## Decisions to look at (flagged `review`)

- **D-281:** one research call writes the whole brief. The wireframe's "5 agents" became five
  sections.
- **D-283:** level and process hints only offer Dismiss. They are never applied.
- **D-285:** no "Ask a follow-up" button. Refresh re-runs the research.
- **D-286:** the privacy line says exactly what is sent: company, role title, level and job
  description text. The wireframe said only the company and role name.
- **D-291:** a persona from research is offered only for its role.
- **D-301:** a waiver. If saving the role fails just after the persona file is written, the
  persona file stays in your library.
- **D-305:** the rule for when a story counts as strong or weak coverage.
- **D-310:** plan items can point to a story. The planner prompt is unchanged.
- **D-316:** with an empty story bank, Today suggests "Write a story for <gap>".

## Fixed at the gate

Two voice screenshot captures from M5 clicked Start before the app knew speech and voices were
ready. That only happened when all the captures ran at once. They now wait first, as the E2E test
already did, and all 38 captures then passed 3 times in a row. App code was not changed.

## Numbers

- Features done: 2 of 2.
- Tests: 2,320 Vitest, 41 Playwright and 55 pytest, none skipped.
- Full `test:all`: 32 s against the 300 s budget, green twice in a row.
- Real research is an opt-in check: `npm run smoke:research "<company>"`.

## Next milestone

M7: the system design round on a real Excalidraw whiteboard and the coding round with CodeMirror.
