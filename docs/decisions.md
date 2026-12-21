# Decision log

Every decision made without asking you is logged here, so you can review it at a milestone gate.
This covers clarification answers, review waivers and deviations from the wireframes.
Rows marked **review** are the ones worth a look.

| ID | Date | Where | Decision | Why | Flag |
|----|------|-------|----------|-----|------|
| D-001 | 2026-12-19 | M0 | TypeScript end to end: Vite + React, Hono, npm workspaces; Python only for the M5 voice sidecar | One language and shared zod schemas; MDX tooling is native to JS; fast in-process tests | |
| D-002 | 2026-12-19 | M0 | No database in v1: files plus an in-memory index with a file watcher | Files are the source of truth; data volume is small | |
| D-003 | 2026-12-19 | M0 | v1 LLM is Claude through the `claude` CLI only; no Ollama | Your direction; quality matters more than local-only for technical grading | |
| D-004 | 2026-12-19 | M0 | Every job defaults to `claude-opus-5-5`, with effort per job (interviewer low, grader high, coach medium, planner high, extraction low, research medium); full model IDs pinned | Most capable widely used model, with effort as the speed lever; pinned IDs keep grading stable | review |
| D-005 | 2026-12-19 | M0 | System design diagrams are drawn in Excalidraw and serialized to text for the model | A real whiteboard feel, and the model reasons over structure | review |
| D-006 | 2026-12-19 | M0 | Wireframe open questions resolved with the proposed defaults: small plan changes apply automatically and big ones are proposed; the coach's pick refreshes after each session and daily; history is kept forever with per-session delete; the foundation keeps at least 25% of plan time; compensation data is only what you enter | Recommendations from the v0.3 review | |
| D-007 | 2026-12-19 | M0 | Readiness is shown as a label with the number available on hover | Avoids false precision (wireframe open question) | |
| D-008 | 2026-12-19 | M0 | Full loop and offers come last (M8); research waits until M6, after roles and the plan work without it | Each milestone is usable on its own | |
| D-009 | 2026-12-19 | M0 | Add Gemini through the Antigravity CLI (`agy -p`) as a second provider, selectable per job; Claude stays the default; research stays on Claude in v1 | Your request; `agy` supports the same flags, and open-language has a proven lockdown for it. Constitution amended to 1.1.0 | |
| D-010 | 2026-12-19 | 001 clarify | The app config (library folder) lives at `~/.config/interview-prep/config.yaml` (honors `XDG_CONFIG_HOME`), overridable with `INTERVIEW_PREP_CONFIG` | It records where the library is, so it cannot live inside it; keeping it out of the repo keeps personal paths out of git; tests use a temp file | |
| D-011 | 2026-12-19 | 001 clarify | Screens use real paths (`/today`, `/roles`, `/plan`, `/practice`, `/question-bank`, `/story-bank`, `/history`, `/coach`, `/inbox`, `/settings`); `/` redirects to `/today`. Practice is `/practice`, not the wireframe hash `#setup` | Bookmarkable, readable addresses; "setup" is a wireframe-only name | |
| D-012 | 2026-12-19 | 001 clarify | Light and dark themes follow the OS preference; no manual theme switch yet | Smallest useful step; a switch can be added later without token changes | |
| D-013 | 2026-12-19 | 001 clarify | Saving the library folder creates only the folder itself, not questions/, stories/, plans/, sessions/ | Each later feature creates its own subfolder on first write; avoids empty folders the user did not ask for | |
| D-014 | 2026-12-19 | 001 plan | Pin TypeScript 6.0.x rather than the latest 7.x | typescript-eslint 8.76 supports TypeScript < 6.1 only; revisit when it supports 7 | |
| D-015 | 2026-12-19 | 001 plan | Accessibility is enforced with axe in E2E (both themes) instead of eslint-plugin-jsx-a11y | jsx-a11y does not support ESLint 10; axe checks the rendered page, including contrast | |
| D-016 | 2026-12-19 | 001 plan | A config file that is not valid YAML is never overwritten: Settings reports the file and asks you to fix or delete it | No silent loss of hand edits (constitution IV, VI) | |
| D-017 | 2026-12-19 | 001 plan | The app uses the system font stack, not the wireframes' Inter web font | Local-first: no network request just to render text | |
| D-018 | 2026-12-19 | 001 analyze | Waiver (MEDIUM): spec SC-001 (app shows Today within 10 s of start) is checked by hand, not by an automated test | The E2E webServer startup timeout bounds it already; a timing test would be flaky | |
| D-019 | 2026-12-19 | 001 analyze | Coverage is measured by `npm run test:coverage`, not inside `test:all` | Keeps the full check fast; coverage is a SHOULD in constitution II | |
| D-020 | 2026-12-21 | 001 converge | `npm run test:all` runs typecheck, lint, Vitest and Playwright concurrently (each step's output is buffered and shown only on failure) instead of in stages | All four are independent; the full check takes about 6 s instead of about 12 s | |
| D-021 | 2026-12-21 | 001 code review | Fixed three review findings: the API rejects non-loopback Host headers (403 `forbidden_host`, DNS-rebinding guard); an empty or relative `library` in a hand-edited config is reported and the default used; saving keeps a symlinked config.yaml a symlink. No findings waived | Security and data-safety fixes, each with a test written first | |
