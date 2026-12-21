# Quickstart: App shell (001)

Prerequisites: Node 22+ (25 on the dev machine), `npm install`, and once
`npx playwright install chromium`.

## Run it

```bash
npm run dev          # server on 127.0.0.1:4317, web on http://127.0.0.1:5173
```

1. Open http://127.0.0.1:5173 → Today shows, "Today" is current.
2. Click each nav item → its heading and "Coming in Mx" appear.
3. Settings → Library folder shows `~/InterviewPrep` (or your saved choice). Enter
   `/tmp/ip-try`, Save → "Saved", and `/tmp/ip-try` exists. Reload → still shown.
4. Enter `relative/path`, Save → error, field marked invalid.
5. Narrow the window to 360 px → "Menu" button; open it and pick a screen.

Config lands in `~/.config/interview-prep/config.yaml` unless `INTERVIEW_PREP_CONFIG` is set.

## Check it

```bash
npm run test:changed                 # tests for uncommitted changes
npm run test:related -- <files>      # tests related to given files
npm test                             # all unit and integration tests
npm run test:e2e                     # headless E2E (one spec: append its path)
npm run test:all                     # everything, prints duration, fails at >= 300 s
npm run screenshots -- M1            # docs/milestones/M1/*.png, headless
npm run lint && npm run typecheck
```
