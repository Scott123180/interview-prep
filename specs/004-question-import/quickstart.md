# Quickstart: Question import (004)

## Automated

```bash
npm run test:changed                            # while developing
node_modules/.bin/playwright test e2e/question-import.spec.ts   # the two journeys, headless
npm run test:all                                # full check (< 300 s)
```

## By hand

1. `npm run dev`, open the Question bank, press **Import**.
2. Choose `e2e/fixtures/import/questions.csv` and `e2e/fixtures/import/mixed.csv`, press
   **Read files**.
   - Rows from `questions.csv` show categories "from file" or "guessed".
   - In `mixed.csv`: the reworded built-in question shows "Duplicate of …" unchecked; the
     repeated row shows "Same as mixed.csv row 2"; the empty row and the bad level are errors
     naming the row and field.
3. Change one category, press **Import N questions**.
   - Done shows the counts and "View in question bank", which opens the collection
     "Imported: questions.csv and 1 more (<today>)".
   - The library has one file per imported question under `questions/<category>/<subcategory>/`
     with `source: imported`, and `collections/imported-….yaml`.
4. Import the same files again: every question row is a duplicate and unchecked (SC-002).
5. Press **Import more**, choose the folder `e2e/fixtures/import/` with **Choose a folder**:
   `notes.txt` is listed as skipped.
6. Security spot checks (covered by unit tests): a `.md` starting `---js` is an error row; a
   `.csv` over 1 MB is an error row without being read; `id: ../../x` is ignored in favour of an
   id made from the title.
