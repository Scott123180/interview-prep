import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { answerByTyping } from '../support/live.ts';

/** Sub-screens captured after the nav screens (capture.screenshot.ts); the behind project numbers its shots after them. */

export interface SubScreen {
  id: string;
  path: string;
  heading: string | RegExp;
  /** Extra steps before the capture (e.g. selecting two attempts). */
  prepare?: (page: Page) => Promise<void>;
}

/** Two graded fixture sessions (e2e/fixtures/library/, seeded by the config) ask this question. */
const GRADED = '2026-12-09-behavioral-hiring-manager';
const NORTHWIND = 'northwind-robotics-senior-em-autonomy-platform';
/** The fixture Ferrous Pay role, with a screenshot fixture offer (024, e2e/fixtures/offer-library/). */
const FERROUS = 'ferrous-pay-engineering-manager-payments';
/** The graded fixture system design round (020). */
const DESIGN = '2026-12-15-system-design-staff-engineer';
/** The graded fixture coding round (021). */
const CODING = '2026-12-16-coding-staff-engineer';
/** The fixture full loop over the three graded rounds above (023, e2e/fixtures/library/loops/). */
const LOOP = '2026-12-16-northwind-robotics-senior-em-autonomy-platform-loop';
const CODING_SOLUTION = 'def twoPayments(payments, refund):\n    seen = {}\n    for j, x in enumerate(payments):\n        if refund - x in seen:\n            return [seen[refund - x], j]\n        seen[x] = j\n    return []\n';

async function compareTwoAttempts(page: Page) {
  const card = page.getByRole('region', { name: 'Your attempts' });
  await card.getByRole('checkbox').first().check();
  await card.getByRole('checkbox').last().check();
  await expect(page.getByRole('region', { name: 'Comparison' })).toBeVisible();
}

/** The role's readiness card with one number shown (D-007: label, number on press). */
async function showReadinessNumber(page: Page) {
  const card = page.getByRole('region', { name: 'Readiness and plan' });
  await card.getByRole('button', { name: /On track|Almost there|Needs work|Not measured yet/ }).first().click();
  await card.scrollIntoViewIfNeeded();
}

/** Practice's Coach's pick tab once the coach has worded the picks (013). */
async function waitForPicks(page: Page) {
  await expect(page.getByRole('list', { name: 'Recommendations' })).toBeVisible();
  await expect(page.getByText(/^Your coach is writing/)).toHaveCount(0);
}

/** Today with the nearest round's readiness number shown (013). */
async function showComingUpNumber(page: Page) {
  const coming = page.getByRole('region', { name: 'Coming up' });
  await coming.getByRole('button', { name: /On track|Almost there|Needs work|Not measured yet/ }).first().click();
  await expect(page.getByText(/^Your coach is writing/)).toHaveCount(0);
}

/** The coach once speech to text is known (027), so Message by is not caught while checking. */
async function coachSpeechKnown(page: Page) {
  await expect(page.getByRole('group', { name: 'Message by' }).getByRole('radio', { name: /^Push to talk/ })).toBeEnabled({ timeout: 10_000 });
}

/** The coach with a dictated message in review (027): fake speech to text and Chromium's fake microphone. */
async function coachVoiceInReview(page: Page) {
  await expect(page.getByRole('group', { name: 'Message by' }).getByRole('radio', { name: /^Push to talk/ })).toBeChecked({ timeout: 10_000 });
  const voice = page.getByRole('region', { name: 'Talk to the coach' });
  await voice.getByRole('button', { name: 'Talk to the coach' }).click();
  await expect(voice.getByLabel('Recording time')).toHaveText('0:01');
  await voice.getByRole('button', { name: 'Stop recording' }).click();
  await expect(page.getByRole('region', { name: 'Review before sending' })).toBeVisible();
}

/** A live voice answer in review (016): fake speech to text and Chromium's fake microphone. */
async function voiceAnswerInReview(page: Page) {
  await page.getByRole('radio', { name: '1 question' }).check();
  // Voice becomes the default only once speech to text reports ready; wait for it under load.
  await expect(page.getByRole('radio', { name: /^Push to talk/ })).toBeChecked({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Start interview' }).click();
  const voice = page.getByRole('region', { name: 'Voice answer' });
  await voice.getByRole('button', { name: 'Start answering' }).click();
  await expect(voice.getByLabel('Recording time')).toHaveText('0:01');
  await voice.getByRole('button', { name: 'Stop recording' }).click();
  await expect(page.getByRole('region', { name: 'Review before sending' })).toBeVisible();
}

/** A voice answer sent (026): only the microphone shows, and the answer shape names the last answer and its time to start. */
async function voiceAnswerSent(page: Page) {
  await voiceAnswerInReview(page);
  await page.getByRole('region', { name: 'Review before sending' }).getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByRole('heading', { name: 'Last voice answer · Question 1' })).toBeVisible();
  await expect(page.getByText(/^Time to start, last answer:/)).toBeVisible();
}

/** A live interview with the interviewer voice on and its first turn spoken (017). */
async function interviewerSpeaking(page: Page) {
  await page.getByRole('radio', { name: '1 question' }).check();
  // The interviewer voice turns on only once voices report ready; wait for it under load.
  await expect(page.getByRole('checkbox', { name: /^Interviewer voice/ })).toBeChecked({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Start interview' }).click();
  const voice = page.getByRole('region', { name: 'Interviewer voice' });
  await expect(voice.getByRole('checkbox', { name: "Speak the interviewer's turns" })).toBeChecked();
  await expect(voice.getByRole('button', { name: 'Replay' })).toBeEnabled({ timeout: 10_000 });
}

/** Draw DESIGN_DIAGRAM after the hand-drawn font loads: labels are measured when drawn, and the fallback font is narrower. */
async function drawDiagram(page: Page) {
  await page.evaluate(async () => {
    await Promise.all([...document.fonts].filter((f) => /excalifont/i.test(f.family)).map((f) => f.load()));
    await document.fonts.ready;
  });
  await page.evaluate((skeletons) => (window as unknown as { __designCanvas: { draw: (s: unknown[]) => void } }).__designCanvas.draw(skeletons), DESIGN_DIAGRAM);
}

/** A fixture diagram (020) drawn through the dev-only canvas hook: five labeled boxes and four bound arrows. */
const DESIGN_DIAGRAM = [
  { type: 'rectangle', id: 'app', x: 0, y: 120, width: 160, height: 60, label: { text: 'Mobile app' } },
  { type: 'rectangle', id: 'api', x: 260, y: 120, width: 160, height: 60, label: { text: 'Upload API' } },
  { type: 'rectangle', id: 'store', x: 500, y: 40, width: 220, height: 60, label: { text: 'Object storage' } },
  { type: 'rectangle', id: 'db', x: 500, y: 200, width: 220, height: 60, label: { text: 'Metadata DB' } },
  { type: 'rectangle', id: 'cdn', x: 280, y: 290, width: 130, height: 60, label: { text: 'CDN' } },
  { type: 'arrow', x: 160, y: 150, width: 100, height: 0, start: { id: 'app' }, end: { id: 'api' }, label: { text: 'upload' } },
  { type: 'arrow', x: 420, y: 140, width: 80, height: -70, start: { id: 'api' }, end: { id: 'store' } },
  { type: 'arrow', x: 420, y: 165, width: 80, height: 65, start: { id: 'api' }, end: { id: 'db' } },
  { type: 'arrow', x: 280, y: 320, width: -200, height: -140, start: { id: 'cdn' }, end: { id: 'app' }, label: { text: 'thumbnails' } },
];

/** A live system design round (020) with the fixture diagram, notes and the interviewer's reply to it. */
async function liveDesignRound(page: Page) {
  await page.getByRole('link', { name: 'Practice this question' }).click();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await expect(page.getByRole('region', { name: 'Interviewer', exact: true })).toContainText('Start with the requirements.');
  await page.waitForFunction(() => (window as { __designCanvas?: unknown }).__designCanvas !== undefined);
  await drawDiagram(page);
  await page.getByRole('textbox', { name: 'Notes' }).fill('## Requirements\n- Families share albums\n- 10M users, 2 uploads/day, 3 MB each\n\n## Estimates\n- ≈ 230 uploads/s, peak 700/s');
  await answerByTyping(page);
  await page.getByRole('textbox', { name: 'Your answer' }).fill('Photos go from the app to an upload API, bytes to object storage and metadata to a database.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByRole('region', { name: 'Interviewer', exact: true })).toContainText('I see these components');
  await expect(page.getByRole('region', { name: 'Notes', exact: true }).getByRole('status')).toHaveText('Saved');
  await canvasDrawn(page);
}

/** The canvas is loaded and drawn at its pane's size: no "Loading the canvas…" in the capture (M11 gate lesson, D-575). */
async function canvasDrawn(page: Page) {
  const canvas = page.getByRole('group', { name: 'Drawing canvas' }).locator('canvas').first();
  await expect(canvas).toBeVisible({ timeout: 15_000 });
  await expect.poll(async () => (await canvas.boundingBox())?.width ?? 0).toBeGreaterThan(200);
  await expect(page.getByText('Loading the canvas…')).toHaveCount(0);
}

/** The system design round on a phone (037): one column with the tab bar, the canvas drawn, the answer input pinned. */
async function liveDesignNarrow(page: Page) {
  await page.getByRole('link', { name: 'Practice this question' }).click();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await expect(page.getByRole('region', { name: 'Interviewer', exact: true })).toContainText('Start with the requirements.');
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(page.getByRole('tablist', { name: 'Round areas' })).toBeVisible();
  await answerByTyping(page);
  await canvasDrawn(page);
  // Drawn at the phone's size, so the drawing is centred in the narrow canvas.
  await page.waitForFunction(() => (window as { __designCanvas?: unknown }).__designCanvas !== undefined);
  await drawDiagram(page);
}

/** A live coding round (021) with fixture code, its example results and one hint shown. */
async function liveCodingRound(page: Page) {
  await page.getByRole('link', { name: 'Practice in a mock interview' }).click();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await expect(page.getByRole('region', { name: 'Interviewer', exact: true })).toContainText('find two payments');
  await page.getByRole('textbox', { name: 'Code editor, Python' }).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(CODING_SOLUTION);
  await page.getByRole('button', { name: 'Run tests' }).click();
  await expect(page.getByText('Run: 2 of 2 examples passed')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('tab', { name: /^Hints/ }).click();
  await page.getByRole('button', { name: 'Reveal hint 1 of 3' }).click();
  await expect(page.getByRole('region', { name: 'Problem', exact: true })).toContainText('Hint 1');
}

/** A live coding round in Go (033): the language list, the Go signature and a passing run in its container. */
async function liveCodingGo(page: Page) {
  await page.getByRole('link', { name: 'Practice in a mock interview' }).click();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await expect(page.getByRole('region', { name: 'Interviewer', exact: true })).toContainText('find two payments');
  await page.getByRole('combobox', { name: 'Language' }).selectOption('go');
  await page.getByRole('textbox', { name: 'Code editor, Go' }).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('func twoPayments(payments []int, refund int) []int {\n\tseen := map[int]int{}\n\tfor j, x := range payments {\n\t\tif i, ok := seen[refund-x]; ok {\n\t\t\treturn []int{i, j}\n\t\t}\n\t\tseen[x] = j\n\t}\n\treturn []int{}\n}\n');
  await page.getByRole('button', { name: 'Run tests' }).click();
  await expect(page.getByText('Run: 2 of 2 examples passed')).toBeVisible({ timeout: 15_000 });
}

/** The Python reference of a built-in problem (034), typed in as a passing solution. */
const reference = (id: string) => readFileSync(join(import.meta.dirname, '..', '..', 'apps', 'server', 'src', 'coding', 'reference', `${id}.py`), 'utf8');

async function typeSolo(page: Page, code: string) {
  await page.getByRole('textbox', { name: 'Code editor, Python' }).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(code);
}

/** The coding round in a phone-sized window (036): one column with a tab bar, the answer input pinned. */
async function liveCodingNarrow(page: Page) {
  await page.getByRole('link', { name: 'Practice in a mock interview' }).click();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await expect(page.getByRole('region', { name: 'Interviewer', exact: true })).toContainText('find two payments');
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(page.getByRole('tablist', { name: 'Round areas' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Code editor, Python' })).toBeVisible({ timeout: 15_000 });
}

/** Solving on my own (036): a first run with a failing example. */
async function soloSolving(page: Page) {
  await typeSolo(page, 'def majority(votes):\n    return votes[0]\n');
  await page.getByRole('button', { name: 'Run tests' }).click();
  await expect(page.getByRole('region', { name: 'Test results', exact: true }).getByRole('status')).toContainText(/^Run: /, { timeout: 45_000 });
}

/** A solved attempt's Result with the grader's review (036). */
async function soloResult(page: Page) {
  await typeSolo(page, reference('coding-first-unique-char'));
  await page.getByRole('button', { name: 'Submit' }).click();
  const results = page.getByRole('region', { name: 'Test results', exact: true });
  await expect(results.getByRole('heading', { name: 'Solved' })).toBeVisible({ timeout: 45_000 });
  await results.getByRole('button', { name: 'Review my solution' }).click();
  await expect(results.getByText(/^Line 2:/)).toBeVisible();
}

/** The solved attempt read-only in History (036). */
async function historySolo(page: Page) {
  // Shots run in parallel, so this one makes its own attempt on a problem no other shot uses.
  await page.goto('/solo/coding-range-sums');
  await typeSolo(page, reference('coding-range-sums'));
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('region', { name: 'Test results', exact: true }).getByRole('heading', { name: 'Solved' })).toBeVisible({ timeout: 45_000 });
  await page.goto('/history?type=solo-coding');
  await page.getByRole('main').getByRole('listitem').filter({ hasText: 'Solo coding · ' }).first().getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1, name: /^Solo coding — / })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Final code, Python' })).toBeVisible({ timeout: 15_000 });
}

/** A behavioral mock opened with small talk (028): the interviewer's warm-up and the Small talk card. */
async function liveSmallTalk(page: Page) {
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('checkbox', { name: 'Start with small talk' }).check();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await expect(page.getByRole('log', { name: 'Conversation' })).toContainText('How has your week been so far?');
  await expect(page.getByRole('region', { name: 'Small talk' })).toBeVisible();
}

/** The same mock answered and graded: the report's Small talk section with its rating (028). */
async function smallTalkReport(page: Page) {
  await liveSmallTalk(page);
  await answerByTyping(page);
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  await answer.fill('Pretty good, thanks. Busy but fun. How about yours?');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByText('Question 1 of 1')).toBeVisible();
  await answer.fill('The situation was a disagreement about a launch date. I decided to bring data. I would involve the team earlier. As a result we would ship sooner.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await page.getByRole('link', { name: 'See your feedback' }).click();
  const section = page.getByRole('region', { name: 'Small talk' });
  await expect(section).toContainText('Rating 3.8/5', { timeout: 15_000 });
  await section.scrollIntoViewIfNeeded();
}

/** A mock with notes after each answer: the note on answer 1 in Answer notes (029). */
async function liveAnswerNote(page: Page) {
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('radio', { name: 'After each answer' }).check();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await answerByTyping(page);
  await page.getByRole('textbox', { name: 'Your answer' }).fill('The situation was a disagreement about a launch date. I decided to bring data.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  const notes = page.getByRole('region', { name: 'Answer notes' });
  await expect(notes).toContainText('Question 1 · 3/5');
  await notes.scrollIntoViewIfNeeded();
}

/** A mock with live coach hints: the hint the coach offered by itself for question 1 (029). */
async function liveCoachHint(page: Page) {
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('radio', { name: 'Live coach hints' }).check();
  await page.getByRole('button', { name: 'Start interview' }).click();
  const coach = page.getByRole('region', { name: 'Coach' });
  await expect(coach).toContainText('Offered automatically');
  await coach.scrollIntoViewIfNeeded();
}

/** History's first plan week (030): the fixture check-in conversation and the session that counted for the plan. */
async function historyPlanWeek(page: Page) {
  const week = page.getByRole('region', { name: / · plan week 1$/ });
  await expect(week.getByText(/^Plan ✓/)).toBeVisible();
  await expect(week.getByText(/^Coach · Weekly check-in · /)).toBeVisible();
  await week.scrollIntoViewIfNeeded();
}

/** Sub-screens of built screens: question bank (003), session page, feedback and attempts (007, 008). */
export const subScreens: SubScreen[] = [
  { id: 'question-bank-collections', path: '/question-bank?tab=collections', heading: 'Question bank' },
  { id: 'question-detail', path: '/question-bank/questions/people-underperformer', heading: 'Managing an underperformer' },
  { id: 'question-add', path: '/question-bank/new', heading: 'Add question' },
  { id: 'history-session', path: `/history/${GRADED}`, heading: /^Behavioral mock — / },
  { id: 'feedback-report', path: `/feedback/${GRADED}`, heading: /^Behavioral mock — / },
  { id: 'question-attempts', path: '/question-bank/questions/behavioral-led-incident', heading: 'Leading a production incident', prepare: compareTwoAttempts },
  // Fixture roles (009, e2e/fixtures/library/roles/): Roles is captured with the nav screens above.
  { id: 'role-detail', path: `/roles/${NORTHWIND}`, heading: 'Northwind Robotics' },
  { id: 'role-timeline', path: `/roles/${NORTHWIND}?tab=timeline`, heading: 'Northwind Robotics' },
  // Confirmed themes (011, themes.yaml) and the fixture session practiced for Northwind.
  { id: 'role-prep', path: `/roles/${NORTHWIND}?tab=prep`, heading: 'Northwind Robotics', prepare: (page) => expect(page.getByRole('region', { name: 'Recent sessions' }).getByRole('listitem')).toHaveCount(1) },
  { id: 'role-suggested-level', path: '/roles/ferrous-pay-engineering-manager-payments', heading: 'Ferrous Pay' },
  // Fixture inbox items (010, e2e/fixtures/library/inbox/): Inbox is captured with the nav screens above.
  { id: 'import-paste', path: '/question-bank/import', heading: 'Import questions', prepare: (page) => page.getByRole('textbox', { name: 'Paste text' }).fill('Loop notes. How do you decide when to split a team?') },
  // The fixture plan (012, e2e/fixtures/plan-library/): Prep plan is captured with the nav screens above.
  { id: 'plan-intake', path: '/plan/start', heading: "Let's build your prep plan" },
  { id: 'role-prep-readiness', path: `/roles/${NORTHWIND}?tab=prep`, heading: 'Northwind Robotics', prepare: showReadinessNumber },
  // The coach's pick for the fixture plan (013): Today and Roles are captured with the nav screens above.
  { id: 'practice-coach-pick', path: '/practice', heading: 'Practice', prepare: waitForPicks },
  { id: 'today-coming-up', path: '/today', heading: 'Today', prepare: showComingUpNumber },
  // A fixture check-in (015, e2e/fixtures/plan-library/coach/) with the coach's proposed plan change.
  { id: 'coach-conversation', path: '/coach/2026-12-22-check-in-next-week-is-christmas-i-can', heading: 'Coach', prepare: async (page) => {
    await expect(page.getByRole('region', { name: 'Proposed plan change' }).getByRole('button', { name: 'Apply' })).toBeVisible();
    await coachSpeechKnown(page);
  } },
  // Voice answers (016): a transcript in review with its delivery, and Settings › Speech to text.
  { id: 'live-voice-review', path: '/practice?tab=all', heading: 'Practice', prepare: voiceAnswerInReview },
  // Live answer polish (026): one input per mode, the last voice answer and its time to start.
  { id: 'live-voice-sent', path: '/practice?tab=all', heading: 'Practice', prepare: voiceAnswerSent },
  { id: 'settings-speech', path: '/settings#speech-title', heading: 'Settings', prepare: async (page) => {
    const section = page.getByRole('region', { name: 'Speech to text' });
    await expect(section).toContainText('Ready (test mode)');
    await section.scrollIntoViewIfNeeded();
  } },
  // Settings polish (025): the AI table stacked into labeled job blocks on a phone (Settings itself is captured at 1280 px with the nav screens).
  { id: 'settings-ai-narrow', path: '/settings', heading: 'Settings', prepare: async (page) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(page.getByRole('button', { name: 'Test model for Grader' })).toBeVisible();
  } },
  // Spoken voice (017): the live voice controls, Settings › Voices and Privacy, a kept answer replay.
  { id: 'live-interviewer-voice', path: '/practice?tab=all', heading: 'Practice', prepare: interviewerSpeaking },
  { id: 'settings-voices', path: '/settings#voices-title', heading: 'Settings', prepare: async (page) => {
    const section = page.getByRole('region', { name: 'Voices' });
    await expect(section).toContainText('Ready (test mode)');
    await section.scrollIntoViewIfNeeded();
  } },
  // Container runner (033): Settings › Code runner with the container tool and every image, and a live round in Go.
  { id: 'settings-code-runner', path: '/settings#code-runner-title', heading: 'Settings', prepare: async (page) => {
    const section = page.getByRole('region', { name: 'Code runner' });
    await expect(section).toContainText(/(Podman|Docker) [\d.]+.*ready\./, { timeout: 15_000 });
    await section.scrollIntoViewIfNeeded();
  } },
  { id: 'live-coding-go', path: '/question-bank/questions/coding-two-payments', heading: 'Find two payments that add up to a refund', prepare: liveCodingGo },
  { id: 'settings-privacy', path: '/settings#privacy-title', heading: 'Settings', prepare: async (page) => {
    const section = page.getByRole('region', { name: 'Privacy' });
    await expect(section).toContainText(/Saved audio: \d+ recording/);
    await section.scrollIntoViewIfNeeded();
  } },
  { id: 'history-replay', path: `/history/${GRADED}`, heading: /^Behavioral mock — /, prepare: async (page) => {
    const player = page.getByRole('figure', { name: 'Your answer, recorded' });
    await expect(player).toBeVisible();
    await player.scrollIntoViewIfNeeded();
  } },
  // M6: the Research tab with the fixture brief (018).
  { id: 'role-research', path: `/roles/${NORTHWIND}?tab=research`, heading: 'Northwind Robotics', prepare: (page) => expect(page.getByRole('region', { name: 'Suggestions from research' })).toBeVisible() },
  // M6: the story bank with its matrix, the editor and a graded rehearsal (019, e2e/fixtures/story-library/).
  { id: 'story-bank-matrix', path: '/story-bank', heading: 'Story bank', prepare: (page) => expect(page.getByRole('table', { name: 'Stories by competency' }).getByRole('row')).toHaveCount(7) },
  { id: 'story-editor', path: '/story-bank/incident-command-checkout', heading: 'Taking command of the checkout outage', prepare: (page) => expect(page.getByText(/Rehearsed 1 time/)).toBeVisible() },
  { id: 'story-rehearsal', path: '/feedback/2026-12-20-behavioral-story-rehearsal', heading: /^Behavioral mock — /, prepare: async (page) => {
    const panel = page.getByRole('region', { name: 'Story rehearsal' });
    await expect(panel).toBeVisible();
    await panel.scrollIntoViewIfNeeded();
  } },
  // M7: a live system design round, its report and the read-only diagram in History (020).
  { id: 'live-system-design', path: '/question-bank/questions/design-photo-storage', heading: 'Design photo storage for a family-sharing app', prepare: liveDesignRound },
  { id: 'system-design-report', path: `/feedback/${DESIGN}`, heading: /^System design mock — /, prepare: async (page) => {
    const review = page.getByRole('region', { name: 'Phase review' });
    await expect(review).toBeVisible();
    await review.scrollIntoViewIfNeeded();
  } },
  { id: 'history-diagram', path: `/history/${DESIGN}`, heading: /^System design mock — /, prepare: (page) => expect(page.getByRole('group', { name: 'Final diagram (read-only)' }).locator('canvas').first()).toBeVisible({ timeout: 15_000 }) },
  // M7: a live coding round with code and results, its report and the read-only code in History (021).
  { id: 'live-coding', path: '/question-bank/questions/coding-two-payments', heading: 'Find two payments that add up to a refund', prepare: liveCodingRound },
  { id: 'coding-report', path: `/feedback/${CODING}`, heading: /^Coding mock — /, prepare: async (page) => {
    const comments = page.getByRole('region', { name: 'Code comments' });
    await expect(comments).toBeVisible();
    await comments.scrollIntoViewIfNeeded();
  } },
  { id: 'history-code', path: `/history/${CODING}`, heading: /^Coding mock — /, prepare: (page) => expect(page.getByRole('textbox', { name: 'Final code, Python' })).toBeVisible({ timeout: 15_000 }) },
  // M8: History's Trends tab over the fixture sessions (022).
  { id: 'history-trends', path: '/history', heading: 'History', prepare: async (page) => {
    await page.getByRole('tab', { name: 'Trends' }).click();
    await expect(page.getByRole('region', { name: 'Weakest rubric items' })).toBeVisible();
  } },
  // M8: a full loop planned from the role's upcoming rounds, and the fixture loop's report with its debrief (023).
  { id: 'practice-full-loop', path: `/practice?role=${NORTHWIND}&type=full-loop`, heading: 'Practice', prepare: (page) => expect(page.getByRole('region', { name: 'Rounds' }).getByRole('combobox', { name: 'Type' }).first()).toBeVisible() },
  { id: 'loop-report', path: `/loops/${LOOP}`, heading: 'Northwind Robotics · Senior EM loop', prepare: (page) => expect(page.getByText(/^Loop signal \(practice estimate\)/)).toBeVisible() },
  // M8: two fixture offers side by side with priorities and next steps, the offer form, and the coach role-playing the recruiter (024).
  { id: 'offers', path: '/offers', heading: 'Offers', prepare: (page) => expect(page.getByRole('table', { name: 'Your offers side by side' })).toBeVisible() },
  { id: 'offer-form', path: `/offers/${FERROUS}/edit`, heading: 'Offer: Ferrous Pay · Engineering Manager, Payments', prepare: (page) => expect(page.getByRole('radio', { name: 'Options' })).toBeChecked() },
  { id: 'coach-offers', path: `/coach?mode=offers&offer=${FERROUS}&from=roleplay`, heading: 'Coach', prepare: async (page) => {
    await expect(page.getByText('Offer: Ferrous Pay · EM II')).toBeVisible();
    await coachSpeechKnown(page);
  } },
  // M9: dictating to the coach, a transcript in review before sending (027).
  { id: 'coach-voice', path: '/coach', heading: 'Coach', prepare: coachVoiceInReview },
  // M9: a mock that opens with small talk, and the small talk rated in its report (028).
  { id: 'live-small-talk', path: '/practice?tab=all', heading: 'Practice', prepare: liveSmallTalk },
  { id: 'small-talk-report', path: '/practice?tab=all', heading: 'Practice', prepare: smallTalkReport },
  // M9: a note after each answer, and a live coach hint in the Coach panel (029).
  { id: 'live-answer-note', path: '/practice?tab=all', heading: 'Practice', prepare: liveAnswerNote },
  { id: 'live-coach-hint', path: '/practice?tab=all', heading: 'Practice', prepare: liveCoachHint },
  // M9: History grouped by plan week with a plan tag and a coach conversation, and the Coach chats filter (030).
  { id: 'history-plan-weeks', path: '/history', heading: 'History', prepare: historyPlanWeek },
  { id: 'history-coach-chats', path: '/history?type=coach-chats', heading: 'History', prepare: (page) => expect(page.getByText(/^Coach · Weekly check-in · /).first()).toBeVisible() },
  // M11: the one-window coding round (the live-coding shot above) on a phone, Solve problems, solving on my own,
  // a solved result with the review, and the attempt in History (036).
  { id: 'live-coding-narrow', path: '/question-bank/questions/coding-two-payments', heading: 'Find two payments that add up to a refund', prepare: liveCodingNarrow },
  { id: 'solve-problems', path: '/practice?tab=solve', heading: 'Practice', prepare: (page) => expect(page.getByRole('table', { name: 'Problems' })).toBeVisible() },
  { id: 'solo-solving', path: '/solo/coding-majority-vote', heading: 'The value with a majority', prepare: soloSolving },
  { id: 'solo-result', path: '/solo/coding-first-unique-char', heading: 'First character that appears once', prepare: soloResult },
  { id: 'history-solo', path: '/history?type=solo-coding', heading: 'History', prepare: historySolo },
  // M12: the system design round in one window (the live-system-design shot above) on a phone (037).
  { id: 'live-system-design-narrow', path: '/question-bank/questions/design-photo-storage', heading: 'Design photo storage for a family-sharing app', prepare: liveDesignNarrow },
];
