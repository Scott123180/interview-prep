---
name: orchestrate
description: "Drive the roadmap: build each feature of the current milestone through the speckit workflow with automatic review, then stop at the milestone gate for the user's review. Args: none (continue), 'approve' (accept the waiting milestone and go on), 'status', or free-text feedback on the waiting milestone."
argument-hint: "[approve | status | <feedback on the milestone under review>]"
user-invocable: true
---

# Orchestrator

You drive `docs/roadmap.md` from one milestone gate to the next with as little human input as
possible. The human is consulted **only at milestone gates**. Everything between gates is
autonomous: features are specified, planned, built, tested and reviewed without questions.

Read first, every run: `docs/roadmap.md`, `.specify/memory/constitution.md`, `docs/decisions.md`
(the tail is enough), and `docs/architecture.md` (only the first time in a session).

## 1. Work out where you are

The current milestone is the first one in `docs/roadmap.md` whose status is not `approved`.

Handle the arguments (`$ARGUMENTS`):

- **`status`**: report the current milestone, each feature's status and any `blocked` reasons,
  then stop.
- **`approve`**: valid only if the current milestone is `awaiting-review`.
  1. Merge its branch into `main`: `git checkout main && git merge --no-ff mN-<name>`. For M0,
     which has no branch, commit the groundwork on `main` instead. If `main` does not exist yet,
     create it from the current HEAD.
  2. Set the milestone to `approved` and commit the roadmap change.
  3. Continue with the next milestone (step 2).
- **Free text while a milestone is `awaiting-review`**: this is review feedback.
  1. Log each point in `docs/decisions.md` as a row with source `M<N> review`.
  2. Turn the feedback into work. Small fixes become a new feature row `NNN-mN-review-fixes` in
     the same milestone. A change to an existing spec means re-running that feature with the
     feedback.
  3. Set the milestone back to `in-progress` and continue (step 2).
- **No arguments**: if the milestone is `awaiting-review`, say so, point to
  `docs/milestones/MN-review.md`, and remind the user of `/orchestrate approve` or
  `/orchestrate <feedback>`. Then stop. Otherwise continue (step 2).

## 2. Build the milestone

1. Make sure the milestone branch exists and is checked out:
   `git checkout mN-<name> 2>/dev/null || git checkout -b mN-<name> main`.
   Set the milestone to `in-progress`.
2. For each feature row that is not `done`, in table order, one at a time:
   - Set its status to `building` in the roadmap.
   - Launch the **feature-builder** subagent (`subagent_type: "feature-builder"`) with a
     prompt containing:
     - the feature number, slug and full row text (scope, screens),
     - the milestone branch name,
     - any review feedback from `docs/decisions.md` that applies to it.
   - Wait for its report. Then:
     - `done`: set the status to `done` and record the suite duration it reports.
     - `blocked`: set the status to `blocked` and copy the blocker into the row. Keep going with
       the next feature unless it depends on the blocked one. Blockers are surfaced at the gate.
   - Commit the roadmap update on the milestone branch.
3. Do not take on extra work between gates: no new features, no refactors outside the roadmap.

## 3. Milestone gate

When every feature is `done` (or `blocked` with nothing left that can proceed):

1. Run `npm run test:all` on the milestone branch. It must pass, with zero skipped tests, in
   under 300 s. If it fails or is too slow, fix it first; that is part of the milestone. For a
   repeated failure you cannot fix, record it as a blocker.
2. Run `npm run screenshots` (headless) so the screens land in `docs/milestones/MN/`.
3. Write `docs/milestones/MN-review.md`, under one screen long:
   - **What you can do now**: the user-visible outcome, and how to try it (`npm run dev`, then
     the URL and the screens to visit).
   - **Screenshots**: links to the PNGs.
   - **Decisions to look at**: rows flagged `review` in `docs/decisions.md` from this milestone,
     plus any deviations from the wireframes.
   - **Blocked or deferred**: items with what is needed from the user.
   - **Numbers**: suite duration, test counts, features done.
   - **Next milestone**: its outcome in one line.
4. Set the milestone to `awaiting-review` and commit.
5. Stop. Tell the user, in a few lines, what is ready, where the review note is, and the two ways
   to respond: `/orchestrate approve` or `/orchestrate <feedback>`.

## Rules

- **Never** push, open PRs, or merge into `main` except through `approve`.
- **Never** wait for the user between gates. If something truly needs them (credentials, a
  destructive action, a choice that contradicts the constitution or roadmap), mark that feature
  `blocked` with a clear question and move on.
- Keep your own context small. The feature-builder does the heavy work; you only read its short
  report.
- When the roadmap and a spec disagree, the spec written for that feature wins for its details,
  and the roadmap wins on scope.
