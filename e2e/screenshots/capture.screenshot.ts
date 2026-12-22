import { join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { destinations } from '../../apps/web/src/shell/destinations.ts';
import { parseMilestone, screenshotFileName } from '../../scripts/lib/screenshots-lib.ts';

const outDir = join('docs', 'milestones', parseMilestone([], process.env));

destinations.forEach((destination, index) => {
  test(`capture ${destination.label}`, async ({ page }) => {
    await page.goto(destination.path);
    await expect(page.getByRole('heading', { level: 1, name: destination.label })).toBeVisible();
    await expect(page.getByText(/^Loading/)).toHaveCount(0);
    await expect(page.getByText(/^Your coach is writing/)).toHaveCount(0);
    await page.screenshot({ path: join(outDir, screenshotFileName(index, destination.id)), fullPage: true });
  });
});

interface SubScreen {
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

/** Sub-screens of built screens: question bank (003), session page, feedback and attempts (007, 008). */
const subScreens: SubScreen[] = [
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
];

subScreens.forEach((screen, index) => {
  test(`capture ${screen.id}`, async ({ page }) => {
    await page.goto(screen.path);
    await expect(page.getByRole('heading', { level: 1, name: screen.heading })).toBeVisible();
    await expect(page.getByText(/^Loading/)).toHaveCount(0);
    await screen.prepare?.(page);
    await page.screenshot({ path: join(outDir, screenshotFileName(destinations.length + index, screen.id)), fullPage: true });
  });
});
