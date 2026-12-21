# M1 review: foundation and question bank

## What you can do now

Run `npm run dev` and open http://127.0.0.1:5173.

- **Navigation:** every screen from the wireframe is in the navigation. Screens not built yet
  say which milestone brings them.
- **Settings → Library:** choose your library folder (default `~/InterviewPrep`).
- **Question bank:**
  - Browse 41 starter questions by category and subcategory, search them all, and open a
    question's detail.
  - Add or edit questions. Each one is saved as a Markdown file in your library. Editing a
    built-in question saves your own copy, and "Revert to built-in" goes back.
  - Make your own collections. "Never practiced" fills itself.
- **Import:** bring in questions from .md, .yaml, .json or .csv files, or a folder.
  - Review each row first: pick its category, and see duplicates and errors.
  - Nothing is saved until you confirm. Each import becomes its own collection.
- **Hand edits:** change a file in your library by hand and the app shows the change within
  about 200 ms. A broken file is listed by file and field.

## Screenshots

In `docs/milestones/M1/`:

- [Question bank](M1/05-question-bank.png)
- [Collections](M1/11-question-bank-collections.png)
- [Question detail](M1/12-question-detail.png)
- [Add question](M1/13-question-add.png)
- [Settings](M1/10-settings.png)
- [Today placeholder](M1/01-today.png)

## Decisions to look at

You asked for the recommended option on every flagged decision, so all are accepted:

- **D-022:** "Technical deep dive" is a System design subcategory.
- **D-037:** file headers must be plain YAML, so no code can run from them.
- **D-038:** parts that need practice wait for M2, so "Practice this question" is greyed out.
- **D-041:** "practiced" means the question appears in a session file.
- **D-052:** imported questions go in the normal category folders.
- **D-054:** an imported row with no category stays unchecked until you pick one.
- **D-055:** no paste-text box; AI extraction from pasted text comes in M3.
- **D-058:** a dropped folder isn't opened; use "Choose a folder".

Other differences from the wireframes: the system font instead of Inter (D-017), and light or dark
follows your OS setting (D-012).

## Blocked or deferred

Nothing is blocked. One gap is accepted for now: a library folder that is missing when the app
starts isn't watched until you save it again in Settings (D-034).

## Numbers

- Features done: 4 of 4.
- Tests: 496 Vitest and 16 Playwright, none skipped.
- Full `test:all`: 12.1 s against the 300 s budget.

## Next milestone

M2: Claude and Gemini through their command-line tools, a text mock interview, a graded feedback
report, and history.
