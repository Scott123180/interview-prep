# Interview Prep — Wireframes (v0.5, 2026-12-31)

These wireframes are the first spec input for this project. Open `index.html` in a browser.
The left list shows every screen. The blue numbered markers on each screen match the
**spec notes** panel on the right, and you can hide the notes with the checkbox. Some parts
respond to clicks: the mic on *Live: behavioral*, the phases, the hints and *Run tests* on
the live screens, the bank filters, the import steps and *Listen to feedback*. **Full window**
(top bar; Esc leaves it) shows the app frame alone at the browser's size, which is how the
one-window coding screens are meant to be judged.

The notes in `index.html` are the detailed requirements. This file covers the product summary,
the decisions that apply across screens, the data layout, the open questions and a suggested
roadmap split, all in a form `/speckit-specify` can read directly.

## Product in one paragraph

This is a local-first, **coach-led** app for preparing for technical interviews, built for
someone who interviews both as an engineering manager and as an individual contributor. You tell
the coach what you're preparing for: role, company, date, rounds, your background and the time
you have. The coach measures where you stand with a baseline mock and builds a week-by-week
**prep plan**. Each day it recommends the next session and says why. You can always ignore it
and pick from every option yourself. Mock interviews run with an AI interviewer by voice or
text: behavioral, people management, system design, coding, open-ended or a full loop. Each one
is graded against a rubric, read back to you aloud, kept in your **history**, and fed back into
the plan. Questions are plain local files organized by **category and subcategory**, with
collections on top.

## What changed in v0.5 (2026-12-31, feature 037: system design workspace)

- **Live: system design fits one window**, as the user approved at the M10 gate (D-558 answer 6).
  It reuses the coding round's workspace: the same one-row header that measures itself (phase
  stepper with the suggested times, then a phase menu), a left pane with Problem / Transcript tabs
  above the docked interviewer (latest turn, compact voice row, Move on, the one answer input),
  and a right pane with the diagram above resizable notes (Notes and *What the interviewer sees*
  tabs, the save state always shown). Below 1024 px the panes become tabs (Problem, Diagram,
  Notes, Interviewer) with the answer input pinned at the bottom.

## What changed in v0.4 (2026-12-31, feature 035: coding screens)

Design only, for review at the M10 gate; feature 036 builds what is approved. Design note with
measurements and options: `specs/035-coding-screen-wireframe/design.md`.

- **Live: coding fits one window** (D-426). The built round is a 2222 px page (2.8 screens at
  1280 × 800) with the mic 1300 px below the editor. v0.4 has a one-row header with the phase
  stepper, a left pane with Problem / Hints / Transcript tabs above a docked interviewer strip
  (latest turn, voice, silence tag, the one answer input), and a right pane with the editor above
  a resizable test console. Panes resize by mouse or keyboard and scroll inside; below 1024 px
  the panes become tabs with the answer input pinned at the bottom.
- **Solo coding** (D-427): a third Practice tab, *Solve problems* (pattern, difficulty, status and
  level filters, status per problem, progress by pattern, Start next problem), and a solving
  screen with the same layout minus the interviewer, phases, voice and grade: hints on request,
  Show approach, an optional timer, Run tests, Submit, then a result with the reference
  complexity, an on-request review and Next problem. Attempts are sessions in the library,
  listed in History as *Solo coding*, with their own Trends card, and they count toward plan
  items that ask for coding problems.
- **Gate questions** are listed under *Open questions for the gate* in the notes of *Practice*,
  *Live: coding* and *Solo coding: solve* (six in all, each with a recommendation).

## What changed in v0.3 (multiple roles, levels, context)

- **Roles are first-class.** A *Roles* pipeline board tracks every role through researching,
  applied, screening, interviewing, offer and closed. Each role has a detail screen with four
  tabs: Overview (level, process, job description, people), Research, Prep and Timeline.
- **The plan has layers.** The *foundation* plan is always on: stories, fundamentals and
  delivery, graded at your target levels. Each active role adds an *overlay* with its own date
  and rounds. Shared items count once for every role, and the nearest hard date gets time first.
  The plan shows planned against available hours.
- **Falling behind leads to a re-plan, not a backlog.** The *Plan: behind schedule* screen offers
  four ways forward (trim to essentials, add time, narrow focus, pause) and previews exactly what
  is dropped, kept or moved. The whole re-plan is one undoable entry.
- **Levels use one scale the app owns.** A company's title ("M2", "L6", "EM II") maps to the app
  scale (EM → Senior EM → Director → Sr Director; Senior → Staff → Senior Staff → Principal). Each
  mapping shows its evidence and a confidence, and you confirm it. The confirmed level sets the
  grading bar for that role, and the company's stated values add rubric items. Generic practice
  uses the app scale alone.
- **Research agents** (opt-in, need web search) cover products and strategy, engineering
  culture and stack, values, interview reports, and news. Every finding is cited and dated, and
  unverified items are marked. Only the company and role name are sent.
- **The context inbox** takes dropped files (.pdf, .docx, .eml, .md, .txt), pasted text or links,
  and a watch folder. The AI extracts suggestions (new role, date change, rounds, contacts, stage,
  offer terms) and you apply or dismiss each one. There are no email integrations in v1;
  connectors come later and are off by default.
- **Offers and negotiation** are sketched as a later milestone: offers side by side, your
  priorities, and a negotiation coach (deadlines, drafted emails, role-play, team-match questions).

## What changed in v0.2 (from review feedback)

- **The coach and the plan lead.** Two new screens, *Plan intake* and a full *Prep plan*. The
  plan has weekly items, a readiness score per round, and a "what changed" log with undo.
- **Today replaces Home.** It opens on the coach's pick with a reason, a Start button, "See all
  options" and a shorter alternative.
- **Practice is tailored.** It opens on the *Coach's pick* tab (up to three recommendations,
  each with a reason). *All options* is one tab away, prefilled from the top pick.
- **History has its own screen.** Sessions and coach chats are grouped by plan week, with replay,
  attempt-over-attempt change, compare attempts, and transcript search. Trends moved to a tab.
- **The question bank is browsed by category and subcategory**, plus collections built by the
  coach, by an import, by hand, or from saved filters.
- **Each job picks its own provider:** interviewer, coach and plan, grader, import, speech to
  text, voices.

## Screens

| Group | Screen | Hash | Purpose |
|-------|--------|------|---------|
| Coach and plan | Today | `#today` | The coach's pick across roles, coming-up events, plan items, readiness by role, a behind banner |
| Coach and plan | Getting started | `#plan-intake` | Direction and target levels, optional roles, about you, self-check, baseline, draft plan |
| Coach and plan | Prep plan | `#plan` | Foundation and role overlays, capacity, layer filter, a "what changed" log, plan rules |
| Coach and plan | Plan: behind schedule | `#catch-up` | Four re-plan options with a preview of what changes |
| Coach and plan | Coach | `#coach` | Coaching by voice or text in several modes, plan-change proposals with Apply |
| Roles | Roles | `#roles` | Pipeline board of roles, with the foundation above it |
| Roles | Role detail | `#role` | Level calibration, process, job description, research agents, role prep, timeline |
| Roles | Context inbox | `#context-inbox` | Drop or paste anything; apply or dismiss the extracted suggestions |
| Roles | Offers | `#offers` | Later: compare offers, priorities, negotiation coach |
| Practice | Practice | `#setup` | The Coach's pick, All options (practice for a role or at a generic level; Coding offers Mock interview or Solo practice) and Solve problems (solo coding list) tabs |
| Practice | Live: behavioral | `#live-behavioral` | Voice Q&A with push-to-talk, review before sending, STAR tracker, coach hints, scratchpad |
| Practice | Live: system design | `#live-system-design` | One window like Live: coding: header with phases, problem tabs and the docked interviewer, diagram, resizable notes (v0.5) |
| Practice | Live: coding | `#live-coding` | One window: header with phases, problem tabs and the docked interviewer, editor, test console, hint ladder, silence nudge (v0.4) |
| Practice | Solo coding: solve | `#coding-practice` | Solo mode: problem tabs, editor, console, hints on request, timer, Submit, result and review (v0.4) |
| Practice | Feedback report | `#feedback` | Hiring signal, rubric, spoken summary, transcript review, stronger outline, next steps added to the plan |
| Content | Question bank | `#question-bank` | Categories and subcategories, collections, search, a list with a breadcrumb |
| Content | Question detail | `#question` | Signals, follow-ups, matching stories, attempts |
| Content | Import | `#import` | Files or pasted text, then review (category, duplicates, errors), then import |
| Content | Story bank | `#story-bank` | STAR stories, a coverage matrix, rehearsal |
| Record | History | `#history` | Sessions tab (by plan week and role, replay, compare attempts, search) and Trends tab |
| System | Settings | `#app-settings` | A provider per job (including research), voices, library folder, privacy |
| — | Flow map | `#flow` | How the screens connect, plus the change list |

## Decisions that apply across screens (proposed)

These follow the patterns already proven in `~/git/open-language` and `~/git/speech-to-text`:

- **Claude for the AI, local for voice.** (Updated after v0.3; see `docs/architecture.md`.) Every
  AI job runs on Claude through the user's signed-in Claude Code CLI, with the model and effort
  set per job. Speech-to-text and voices are local sidecars from M5. The app says plainly what
  leaves the machine, and audio never does.
- **Provider interfaces.** Every AI capability sits behind an interface: interviewer, coach and
  plan, grader, import and extraction, company research, STT and TTS. Feature code never imports a concrete provider.
- **Stack.** TypeScript end to end: a Vite/React frontend and a Hono backend. Everything is
  stored as files (Markdown/MDX + YAML) with an in-memory index, and there is no database. See
  `docs/architecture.md`.
- **The voice turn** follows the speech-to-text repo: record, then accept or re-record, then
  transcribe locally, then send. Hands-free mode adds voice activity detection.
- **Content is data.** Interview types, rubrics, personas, competency lists, the taxonomy and
  the level scale are data files, so adding one needs no code change.
- **Suggestions, not silent changes.** Anything the AI infers (inbox extraction, level mapping,
  plan changes, research) is shown with its source and either confirmed by you or logged with an
  undo.
- **One primary action per screen.** Live screens run in focus mode with the app navigation
  hidden.

## Library layout (proposed)

```
~/InterviewPrep/
  taxonomy.yaml                  # categories → subcategories (user-extendable)
  questions/<category>/<subcategory>/<slug>.md   # YAML front matter + question text
  collections/<slug>.yaml        # list of question ids, or a saved filter
  scale.yaml                     # the app's level scale (EM and IC ladders)
  roles/<slug>/role.yaml         # company, title, their level → scale level (+ evidence), stage, dates, rounds, contacts
  roles/<slug>/research/*.md     # cited research briefs, one per agent
  roles/<slug>/timeline.jsonl    # events and notes
  inbox/                         # watch folder; processed items move to inbox/done/
  offers/<slug>.yaml             # later milestone
  plans/<slug>/plan.yaml         # foundation + overlays, weeks, items, status
  plans/<slug>/changes.jsonl     # what-changed log (reason, before/after, undo)
  stories/<slug>.md              # STAR fields in front matter or sections
  personas/<slug>.yaml           # interviewer + coach personas (prompt, voice, pushback)
  rubrics/<type>.yaml            # rubric dimensions + level expectations
  sessions/<id>/                 # transcript.json, scratchpad.md, report.json (+ audio if kept)
```

Question front matter fields: `id`, `category`, `subcategory`, `levels`, `tracks`, `tags`, `follow_ups`, `signals`.
Coding questions also carry `tests` and `starter_code`.

## Open questions (for /speckit-clarify)

1. Does v1 include the full loop, or does it ship single-round types first?
2. Is the system design diagram a drawing canvas or a text diagram such as Mermaid? A text
   diagram is cheaper to build and easier for the model to read.
3. Does the interviewer interrupt long answers? The proposal is to make this a persona setting.
4. Does the coding interviewer watch code live, or only see it on Run or when asked?
5. Is duplicate detection on import exact-text only in v1, or embedding-based?
6. Does grading use the interviewer model or a separate grading model? Settings allow both.
7. Does the plan change itself after every session, or propose changes for you to accept?
   The proposal: small changes apply automatically (logged and undoable) and big ones are
   proposed.
8. How often does the coach's pick refresh? The proposal: after each session and at the start
   of each day.
9. Is history kept forever? The proposal: yes, with export and delete per session.
10. Does research refresh automatically before each interview date, or only on request?
11. Is readiness a number or a label? Labels avoid false precision.
12. Is compensation data only what you enter? The proposal: yes, plus sources the research
    agents cite.
13. What share of the week is the foundation's minimum? The proposal: 25%.

## Suggested milestones (superseded by `docs/roadmap.md`)

1. **Foundation:** constitution, library folder plus file schemas, the level scale, taxonomy,
   question bank (categories, list, detail), import from files.
2. **Text interview loop:** Practice with the All options tab at a generic level, a typed
   interview, a feedback report with rubric grading, the History sessions list.
3. **Roles and the inbox:** the Roles board, role detail (Overview, Timeline), the inbox with
   extraction and apply/dismiss, level calibration, Practice for a role.
4. **Coach and the layered plan:** Getting started, foundation plus overlays, Today, Coach's
   pick, the "what changed" log, the behind-schedule re-plan.
5. **Voice:** STT (push-to-talk, then review), TTS interviewer and coach, spoken feedback,
   replay.
6. **Research agents:** cited research briefs per role, values in grading, role personas,
   AI-generated role collections.
7. **Story bank and coach chat:** STAR stories, the coverage matrix, coach modes, plan-change
   proposals.
8. **System design and coding rounds:** phases, notes and diagram; editor, test runner, hints.
9. **Trends and full loop:** the Trends tab, readiness, multi-round sessions.
10. **Offers and negotiation:** compare offers, the negotiation coach, team matching.
