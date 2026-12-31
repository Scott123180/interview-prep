# Tasks: Known gaps from the M10 and M11 gates (038)

Test tasks come first in each phase (TDD). E2E is headless Playwright.

## Phase 1: Go name clash (US1)

- [x] T001 [US1] Glue tests: aliased `ipharness_json` import and `ipharness_call`; `goSource` renames a top-level `main` keeping lines; `goNodes` omits node types the solution declares (`apps/server/src/coding/glue.test.ts`)
- [x] T002 [US1] Real-container test: a Go solution declaring `json`, `io`, `regexp`, `debug`, `time`, `fmt`, `os`, `reflect`, `call`, `main` and `ListNode` compiles and passes (`apps/server/src/coding/runner.test.ts`)
- [x] T003 [US1] Alias every import and rename `call` in `apps/server/src/coding/harness/harness.go`; move ListNode/TreeNode out
- [x] T004 [US1] `goCall`, `goSource`, `goNodes` in `apps/server/src/coding/glue.ts`; `nodes.go` in `apps/server/src/coding/languages.ts`
- [x] T005 [US1] `npm run coding:verify -- --languages go`: 145/145

## Phase 2: Import keywords (US2)

- [x] T006 [US2] Matcher tests: long last words run on, short ones match whole or with plain endings, not inside longer words (`apps/server/src/questionImport/categorize.test.ts`)
- [x] T007 [US2] Built-in taxonomy tests: the execution/growth misfiles and the intended exec/people-growth prompts (`apps/server/src/questionImport/seedDuplicates.test.ts`)
- [x] T008 [US2] Short-word matcher in `apps/server/src/questionImport/categorize.ts`
- [x] T009 [US2] `growth-mentoring` keywords and the rule's comment in `content/taxonomy.yaml`
- [x] T010 [US2] Import E2E unchanged (`e2e/question-import.spec.ts`)

## Phase 3: Live answer box (US3)

- [x] T011 [US3] LiveSessionScreen test: Typing clicked while speech to text is checked stays chosen after the check (`apps/web/src/practice/LiveSessionScreen.test.tsx`)
- [x] T012 [US3] `onReselect` in `apps/web/src/ui/ChoiceGroup.tsx`, used by `AnswerModeSwitch` in `apps/web/src/practice/LiveSessionScreen.tsx`
- [x] T013 [US3] `answerByTyping` waits on the live screen's own group (`e2e/support/live.ts`)
- [x] T014 [US3] Ten cold `npm run screenshots` runs pass

## Phase 4: Polish

- [x] T015 Decisions D-588 onward in `docs/decisions.md`; architecture note for the Go harness names
- [x] T016 `npm run test:all` green, under 300 s, no skips
