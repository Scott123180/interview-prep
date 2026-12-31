import { join } from 'node:path';
import { expect, test } from '../support/clock.ts';
import { destinations } from '../../apps/web/src/shell/destinations.ts';
import { parseMilestone, screenshotFileName } from '../../scripts/lib/screenshots-lib.ts';
import { subScreens } from './screens.ts';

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

subScreens.forEach((screen, index) => {
  test(`capture ${screen.id}`, async ({ page }) => {
    await page.goto(screen.path);
    await expect(page.getByRole('heading', { level: 1, name: screen.heading })).toBeVisible();
    await expect(page.getByText(/^Loading/)).toHaveCount(0);
    await screen.prepare?.(page);
    await page.screenshot({ path: join(outDir, screenshotFileName(destinations.length + index, screen.id)), fullPage: true });
  });
});
