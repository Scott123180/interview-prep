import { expect, type Page } from '@playwright/test';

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
  { id: 'coach-conversation', path: '/coach/2026-12-22-check-in-next-week-is-christmas-i-can', heading: 'Coach', prepare: (page) => expect(page.getByRole('region', { name: 'Proposed plan change' }).getByRole('button', { name: 'Apply' })).toBeVisible() },
  // Voice answers (016): a transcript in review with its delivery, and Settings › Speech to text.
  { id: 'live-voice-review', path: '/practice?tab=all', heading: 'Practice', prepare: voiceAnswerInReview },
  { id: 'settings-speech', path: '/settings#speech-title', heading: 'Settings', prepare: async (page) => {
    const section = page.getByRole('region', { name: 'Speech to text' });
    await expect(section).toContainText('Ready (test mode)');
    await section.scrollIntoViewIfNeeded();
  } },
  // Spoken voice (017): the live voice controls, Settings › Voices and Privacy, a kept answer replay.
  { id: 'live-interviewer-voice', path: '/practice?tab=all', heading: 'Practice', prepare: interviewerSpeaking },
  { id: 'settings-voices', path: '/settings#voices-title', heading: 'Settings', prepare: async (page) => {
    const section = page.getByRole('region', { name: 'Voices' });
    await expect(section).toContainText('Ready (test mode)');
    await section.scrollIntoViewIfNeeded();
  } },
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
];
