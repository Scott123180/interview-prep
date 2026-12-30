# Quickstart: System design round (020)

## Automated

```bash
npm run test:related -- packages/shared/src/diagramText.ts packages/shared/src/design.ts
npm run test:related -- apps/server/src/practice/design.ts apps/server/src/routes/practice.ts
node_modules/.bin/playwright test e2e/system-design.spec.ts
npm run test:all
```

Expected: the serializer fixtures (empty, bound and unbound arrows, labels, frames, groups, caps)
pass; the E2E journey starts a session, draws two boxes and an arrow through the dev canvas hook,
sees the interviewer echo "Client; API server", accepts Move on, ends, sees the System design
rubric and Phase review, and History shows the diagram; no request leaves 127.0.0.1.

## By hand

1. `npm run dev`, open Practice, choose System design, Start interview.
2. Draw two boxes with labels and an arrow; open "What the interviewer sees".
3. Type notes, send an answer; with the real interviewer, it asks about your components.
4. Press Next phase; watch the tracker's timers.
5. End, open the report: Phase review and Diagram comments; open History: the diagram read-only.
6. Disconnect the network and reload the live screen: the canvas still draws with its fonts.
7. `ls ~/InterviewPrep/sessions/<id>/`: `session.md`, `diagram.excalidraw`, `notes.md`, `feedback.md`.

## Bundle check

`(cd apps/web && npx vite build)`: the main chunk stays within 5 % of 706 kB; Excalidraw is in its
own lazy chunks.
