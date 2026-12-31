import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '../support/clock.ts';
import { destinations } from '../../apps/web/src/shell/destinations.ts';
import { parseMilestone, screenshotFileName } from '../../scripts/lib/screenshots-lib.ts';
import { e2eEnvironment } from '../support/servers.ts';
import { subScreens } from './screens.ts';

// The `behind` project runs after the main one (playwright.screenshots.config.ts): the fixture plan
// starts a week earlier, so last week's items are missed and Kestrel's screen is at risk (014).

const outDir = join('docs', 'milestones', parseMilestone([], process.env));
const { libraryDir } = e2eEnvironment('shots');
const first = destinations.length + subScreens.length;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  const file = join(libraryDir, 'plans', 'main', 'plan.yaml');
  const text = await readFile(file, 'utf8');
  const start = /^start: (\d{4}-\d{2}-\d{2})$/m.exec(text)![1]!;
  const earlier = new Date(Date.parse(`${start}T00:00:00.000Z`) - 7 * 86_400_000).toISOString().slice(0, 10);
  await writeFile(file, text.replace(/^start: .*$/m, `start: ${earlier}`));
});

test('capture today-behind', async ({ page }) => {
  await page.goto('/today');
  await expect(page.getByRole('complementary', { name: 'Behind schedule' })).toBeVisible();
  await expect(page.getByText(/^Loading/)).toHaveCount(0);
  await expect(page.getByText(/^Your coach is writing/)).toHaveCount(0);
  await page.screenshot({ path: join(outDir, screenshotFileName(first, 'today-behind')), fullPage: true });
});

test('capture plan-catch-up', async ({ page }) => {
  await page.goto('/plan/catch-up');
  await expect(page.getByRole('heading', { level: 1, name: "You're a bit behind. Let's re-plan." })).toBeVisible();
  await expect(page.getByRole('region', { name: 'What Trim to essentials changes' })).toBeVisible();
  await page.screenshot({ path: join(outDir, screenshotFileName(first + 1, 'plan-catch-up')), fullPage: true });
});
