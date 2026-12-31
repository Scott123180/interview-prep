# Research: Known gaps (038)

## R1 Go name clash

Go puts a file's import names in the file block and forbids the same name in the package block,
so a solution's `var json` clashed with harness.go's `import "encoding/json"`; `call`, `main`,
`ListNode` and `TreeNode` clashed as package-level names. Aliasing every import with the
`ipharness_` prefix and prefixing `call` removes the clash for every name but the prefix. A
separate package was rejected: Go cannot call another package's unexported functions, and the
solutions' functions are lower case. Go's predeclared names (`len`, `append`, `any`) can still be
shadowed by a solution; no Go arrangement avoids that inside one package, and no starter does it.

## R2 Keyword guess

Measured over the 436 built-in questions (their own category as the answer, title and text as the
input): before 244 categories / 141 subcategories right; with the short-word rule 246 / 143; with
the person phrases for `grow` 247 / 144. No question that was right became wrong except "What you
do today" (open-ended), which had matched by luck and now has no guess.

## R3 `live-answer-note`

Reproduced with a cold Vite cache (`apps/web/node_modules/.vite` removed): 1 failure in 3-4 runs.
Vite reloads each page once while it optimizes dependencies, which slows the Practice page. An
in-page log showed the answer box added at the live screen's first render (speech to text still
being checked, Typing shown as the fallback) and removed 40 ms later when the check reported
ready; the mode switch never received a change. `answerByTyping` had waited on
`getByRole('group', { name: 'Answer by' })`, which right after Start interview can be the setup
form's group (also "Answer by", Push to talk enabled), then checked Typing on the live screen while
Typing was already shown as chosen, so Playwright did not click. The 30 s "element was detached"
form of the failure is the same race seen from `fill`. A person clicking Typing in that window
also lost it: a radio fires no change when clicked while already checked.
