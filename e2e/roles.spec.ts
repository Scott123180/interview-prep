import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';

// One journey (009): add a role, move it, read the move on its timeline, then suggest and confirm
// its level with the fake calibration answer (e2e/fixtures/ai-script.yaml). The fixture roles in
// e2e/fixtures/library/roles/ fill the rest of the board.

const { libraryDir } = e2eEnvironment('e2e');
const SLUG = 'juniper-labs-engineering-manager-platform';

async function expectNoSeriousA11yIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
}

const lane = (page: Page, name: string) => page.getByRole('region', { name: new RegExp(`^${name} \\d+$`) });

test('add a role, move it, see the move on its timeline, then suggest and confirm its level', async ({ page }) => {
  await page.goto('/roles');
  await expect(lane(page, 'Interviewing').getByRole('link', { name: 'Northwind Robotics' })).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  await page.getByRole('link', { name: 'Add role' }).click();
  await page.getByLabel('Company').fill('Juniper Labs');
  await page.getByLabel('Title').fill('Engineering Manager, Platform');
  await page.getByRole('radio', { name: 'EM' }).check();
  await page.getByLabel('Their level name').fill('M2');
  await page.getByLabel('Job description').fill('Lead two teams of engineers through their leads.');
  await page.getByRole('button', { name: 'Save role' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Juniper Labs' })).toBeVisible();

  await page.getByRole('link', { name: '← Roles' }).click();
  await page.getByRole('combobox', { name: 'Stage for Juniper Labs' }).selectOption({ label: 'Applied' });
  await expect(page.getByRole('status')).toHaveText('Moved Juniper Labs to Applied.');
  await lane(page, 'Applied').getByRole('link', { name: 'Juniper Labs' }).click();

  await page.getByRole('tab', { name: 'Timeline' }).click();
  await expect(page.getByRole('tabpanel')).toContainText('Moved from Researching to Applied');

  await page.getByRole('tab', { name: 'Overview' }).click();
  const level = page.getByRole('region', { name: 'Level' });
  await level.getByRole('button', { name: 'Suggest level' }).click();
  await expect(level.getByRole('list', { name: 'Evidence' })).toContainText('Job description: Lead two teams of engineers through their leads');
  await expect(level).toContainText('confidence: high');
  await expectNoSeriousA11yIssues(page);
  await level.getByRole('button', { name: 'Confirm Senior EM' }).click();
  await expect(level).toContainText('Confirmed ✓');
  await expect(level).toContainText('Mocks for this role are graded at Senior EM.');

  const roleFile = await readFile(join(libraryDir, 'roles', SLUG, 'role.yaml'), 'utf8');
  expect(roleFile).toMatch(/status: confirmed/);
  await page.getByRole('link', { name: '← Roles' }).click();
  await expect(lane(page, 'Applied').getByRole('listitem').filter({ hasText: 'Juniper Labs' })).toContainText('M2 → Senior EM ✓');
});
