# UI contract: Question bank (003)

| Route | Screen | h1 | Primary action |
|-------|--------|----|----------------|
| `/question-bank` | Question bank | Question bank | Add question |
| `/question-bank/new` | Add question | Add question | Save question |
| `/question-bank/questions/:id` | Question detail | the question title | Edit |
| `/question-bank/questions/:id/edit` | Edit question | Edit question | Save question |

Query string of `/question-bank`: `tab=collections`, `category`, `subcategory`, `collection`,
`q` (see data-model.md BankView).

Accessible names used by tests and screen readers:

- Tabs: "Categories", "Collections". Search box: "Search all questions".
- Subcategory chips: buttons named "<Subcategory>, <n> questions" (visible text "<Subcategory>
  <n>"); category name buttons "<Category>, <n> questions".
- List: breadcrumb `h2`; "Clear" button; table "Questions"; row checkbox "Select <title>".
- Selection bar: combobox "Collection", button "Add to collection"; in a hand collection,
  "Remove from collection", "Rename collection", "Delete collection".
- New collection: textbox "Collection name", button "Create collection".
- Detail: "Edit", "Delete" or "Revert to built-in", disabled "Practice this question" with
  "Coming in M2".
- Form fields: "Title", "Question text", "Category", "Subcategory", "Tracks" group (EM, IC),
  "Levels" group, "Difficulty", "Tags" (comma-separated), "Signals" and "Follow-ups" (one per
  line); "Save question", "Cancel".
- Each screen has one `role="status"` region for feedback.
