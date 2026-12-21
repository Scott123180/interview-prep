# UI contract: App shell (001)

Stable hooks for E2E and later features. Tests select by role and accessible name, not CSS.

- Landmarks: `navigation` named "App", `main` with id `main`; first focusable element is the
  link "Skip to content".
- Nav links: role `link` with the destination label; the current one has `aria-current="page"`.
- Below 768 px: button "Menu" with `aria-expanded` and `aria-controls` pointing at the nav list.
- Each screen: exactly one `h1` with the destination label; document title
  `<Label> · Interview Prep`.
- Placeholder: paragraph with the purpose, and the text `Coming in <milestone>`.
- Settings: region (`section`) named "Library"; textbox labelled "Library folder"; button
  "Save"; status (`role="status"`) for "Saved" and errors; the textbox has `aria-invalid` and
  `aria-describedby` pointing at the error when invalid.
- Not found: `h1` "Page not found" and link "Go to Today".
