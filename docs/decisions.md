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
