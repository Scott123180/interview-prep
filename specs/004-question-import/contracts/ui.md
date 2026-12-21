# UI contract: Question import (004)

| Route | Screen | h1 | Primary action |
|-------|--------|----|----------------|
| `/question-bank/import` | Import questions | Import questions | Read files → Import N questions → View in question bank |

The Question bank header gains a link "Import" (before "Add question") to `/question-bank/import`.

Accessible names used by tests and screen readers:

- Back link "Question bank". Steps: ordered list named "Import steps", items "1 · Choose source",
  "2 · Review", "3 · Done"; the current one has `aria-current="step"`. Each step has an `h2`
  that receives focus when the step opens.
- Step 1: file input "Choose files" (multiple), folder input "Choose a folder", drop zone
  (region "Drop files here"), list "Chosen files" with a "Clear" button, button "Read files"
  (disabled with no files), region "File format" (Markdown, YAML/JSON, CSV examples), a note
  that pasting text arrives in M3.
- Step 2: summary text "Found N questions in M files."; table "Questions found" with columns
  Import, Question, Category, Status; checkbox "Import <title>"; select "Category for <title>"
  with option groups per category and options "<Subcategory>"; status cells "New", "Duplicate
  of “<title>”", "Same as <file> <location>", "Needs a category", the error text; skipped and
  error rows have no checkbox or select. Buttons "Import N questions" (primary, disabled at 0)
  and "Back".
- Step 3: heading "Imported N questions."; text with the skipped counts and folders written;
  link "View in question bank" (`/question-bank?tab=collections&collection=<id>`), button
  "Import more".
- One `role="status"` region for feedback (reading, importing, errors).
