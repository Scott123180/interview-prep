import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { destinations } from '../../apps/web/src/shell/destinations.ts';
import { parseMilestone, screenshotFileName } from '../../scripts/lib/screenshots-lib.ts';

const outDir = join('docs', 'milestones', parseMilestone([], process.env));

destinations.forEach((destination, index) => {
  test(`capture ${destination.label}`, async ({ page }) => {
    await page.goto(destination.path);
    await expect(page.getByRole('heading', { level: 1, name: destination.label })).toBeVisible();
    await expect(page.getByText(/^Loading/)).toHaveCount(0);
    await page.screenshot({ path: join(outDir, screenshotFileName(index, destination.id)), fullPage: true });
  });
});

/** Sub-screens of built screens (003): question detail and the add-question form. */
const subScreens = [
  { id: 'question-bank-collections', path: '/question-bank?tab=collections', heading: 'Question bank' },
  { id: 'question-detail', path: '/question-bank/questions/people-underperformer', heading: 'Managing an underperformer' },
  { id: 'question-add', path: '/question-bank/new', heading: 'Add question' },
];

subScreens.forEach((screen, index) => {
  test(`capture ${screen.id}`, async ({ page }) => {
    await page.goto(screen.path);
    await expect(page.getByRole('heading', { level: 1, name: screen.heading })).toBeVisible();
    await expect(page.getByText(/^Loading/)).toHaveCount(0);
    await page.screenshot({ path: join(outDir, screenshotFileName(destinations.length + index, screen.id)), fullPage: true });
  });
});
