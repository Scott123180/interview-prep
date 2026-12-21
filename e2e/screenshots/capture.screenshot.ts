import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { destinations } from '../../apps/web/src/shell/destinations.ts';
import { parseMilestone, screenshotFileName } from '../../scripts/lib/screenshots-lib.ts';

const outDir = join('docs', 'milestones', parseMilestone([], process.env));

destinations.forEach((destination, index) => {
  test(`capture ${destination.label}`, async ({ page }) => {
    await page.goto(destination.path);
    await expect(page.getByRole('heading', { level: 1, name: destination.label })).toBeVisible();
    await page.screenshot({ path: join(outDir, screenshotFileName(index, destination.id)), fullPage: true });
  });
});
