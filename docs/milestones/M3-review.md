# M3 review: roles and context

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173.

1. **Roles:** a board with six stage lanes. Add a role, then move it by dragging or with the stage
   select. You can archive and restore roles.
2. **Role page → Overview:** shows the level, rounds, job description, people, links and notes.
   - **Suggest level** maps the company's level to your scale and shows its evidence.
   - You confirm it, pick another level, or set one yourself.
3. **Role page → Timeline:** every stage change, inbox change, practice session and note you add.
4. **Inbox:** paste an email or job description, or drop a .txt, .md, .eml or .pdf file. You can
   also save files into `inbox/` in your library.
   - **Extract** turns the text into suggestions, each quoted from the source: a new role, a
     stage, a round, a contact, their level name, a note or questions.
   - Apply, edit, or dismiss each one. Applied changes can be undone.
5. **Import → "Or paste text":** the questions in your text go through the normal import review.
6. **Practice → Practice for:** pick a role. Its level, round and interviewer are filled in, and
   questions matching the role's confirmed themes come first.
7. **Role page → Prep:**
   - The job description themes, which you confirm or edit.
   - Upcoming rounds, each with **Practice this round**.
   - Recent sessions for the role.
8. **History:** a Role filter, and each row names its role.

## Screenshots

In `docs/milestones/M3/`:

- [Roles](M3/02-roles.png)
- [Role overview](M3/17-role-detail.png)
- [Suggested level](M3/20-role-suggested-level.png)
- [Timeline](M3/18-role-timeline.png)
- [Prep tab](M3/19-role-prep.png)
- [Inbox](M3/09-inbox.png)
- [Paste in import](M3/21-import-paste.png)

## Decisions (accepted with the recommended option, per your instruction)

- **D-118:** level calibration is its own AI job, Opus 5.5 at medium effort.
- **D-119:** Add role opens a form; the inbox is the other way in.
- **D-132:** inbox changes are logged in `inbox/changes.jsonl` until M4's "What changed".
- **D-134:** `.docx` files and job-posting links are deferred.
- **D-152:** themes are extracted only when you press Extract.
- **D-156:** the Prep tab's readiness bars wait for M4.

## Fixed at the gate

The extraction waiver in D-151 is now fixed. One AI suggestion that breaks a field limit is
dropped and counted, instead of failing the whole extraction. This was written test-first, and
the JSON schema sent to the CLI stays strict.

## Still waived

These carry no user-visible risk in normal use:

- **Apply is not atomic:** if writing the change log fails after the role is saved, the
  suggestion stays pending (D-151).
- **Screen-width check:** the 360 px check for the Prep tab is manual only (D-164).

## Numbers

- Features done: 3 of 3.
- `test:all`: 20 s against the 300 s budget, green twice in a row. No real AI calls.

## Next milestone

M4: the prep plan across your roles, Today with the coach's pick, re-planning when you fall behind,
and coach chat.
