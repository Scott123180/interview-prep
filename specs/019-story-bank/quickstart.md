# Quickstart: Story bank (019)

## Automated

```bash
npm run test:changed                      # while working
npx vitest run packages/shared/src/stories.test.ts apps/server/src/stories
npx playwright test e2e/story-bank.spec.ts e2e/story-inbox.spec.ts
npm run test:all                          # before done: green, < 300 s
npm run screenshots -- M6                 # gate: story bank, story editor, rehearsal
```

## By hand (AI_PROVIDER=fake)

1. `AI_PROVIDER=fake AI_FAKE_SCRIPT=e2e/fixtures/ai-script.yaml npm run dev`, open Story bank: every
   competency is listed as missing.
2. New story → fill all four parts, tag Conflict, add a metric → Save: `stories/<slug>.md` exists;
   the matrix shows ● under Conflict and Conflict leaves the Missing list.
3. Edit the file by hand (add `hiring` to competencies), reload: Hiring shows ○ or ●.
4. History → a graded session → report → Save as story: the editor is prefilled; Save.
5. On the story, Rehearse this story → answer → End → report: Story rehearsal panel → Set strength;
   the story shows today as last rehearsed.
6. Inbox: paste a performance review, Extract → story candidate → Apply → Story bank lists a Draft →
   Inbox Undo → the draft is gone.
