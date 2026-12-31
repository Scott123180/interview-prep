import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';
import { answerByTyping } from './support/live.ts';

// One journey (011): a role with a job description → extract and confirm its themes → Practice
// this round → a one-question session for the role → it shows on the Prep tab, the timeline and
// in History filtered by role. Themes and the interviewer come from e2e/fixtures/ai-script.yaml.
// The spec adds its own role, so parallel specs that read the fixture roles are not affected.

const { libraryDir } = e2eEnvironment('e2e');
const ROUND = 'Onsite: behavioral';
const JD = 'Wren Aerospace builds flight software. You will lead incident response and on-call for the avionics platform. Experience mentoring tech leads is a must.';

async function expectNoSeriousA11yIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
}

async function addRole(page: Page): Promise<string> {
  const created = await page.request.post('/api/roles', {
    data: { company: 'Wren Aerospace', title: 'Engineering Manager, Avionics', track: 'em', stage: 'interviewing', jobDescription: JD, rounds: [{ name: ROUND, date: '2099-03-02' }] },
  });
  expect(created.status()).toBe(201);
  const slug = ((await created.json()) as { role: { slug: string } }).role.slug;
  expect((await page.request.put(`/api/roles/${slug}/level`, { data: { level: 'senior_em' } })).ok()).toBe(true);
  return slug;
}

async function answerOneQuestion(page: Page) {
  const log = page.getByRole('log', { name: 'Conversation' });
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  await expect(log).toContainText('Tell me about a time you strongly disagreed');
  await answerByTyping(page);
  await answer.fill('I led the incident call and we rolled back in ten minutes.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(log).toContainText('What would you do differently next time?');
  await answer.fill('I would page the on-call lead sooner.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByText('Interview complete.')).toBeVisible();
}

test('confirm a role’s themes, practice its round, and find the session on the role and in History', async ({ page }) => {
  const slug = await addRole(page);
  await page.goto(`/roles/${slug}?tab=prep`);
  const themes = page.getByRole('region', { name: 'Themes from the job description' });
  await themes.getByRole('button', { name: 'Extract themes' }).click();
  await expect(themes.getByRole('list', { name: 'Themes' })).toContainText('Incident leadership');
  await expect(themes).toContainText('1 left out: its quote is not in the job description.');
  await expectNoSeriousA11yIssues(page);
  await themes.getByRole('button', { name: 'Confirm themes' }).click();
  await expect(themes).toContainText('Confirmed ✓');
  expect(await readFile(join(libraryDir, 'roles', slug, 'themes.yaml'), 'utf8')).toMatch(/^status: confirmed\nextracted_with:\n {2}provider: fake/);

  await page.getByRole('link', { name: `Practice this round: ${ROUND}` }).click();
  await expect(page.getByRole('radio', { name: 'Wren Aerospace · Senior EM' })).toBeChecked();
  await expect(page.getByRole('combobox', { name: 'Round' })).toHaveValue(ROUND);
  await expect(page.getByRole('radio', { name: /^Behavioral/ })).toBeChecked();
  await expect(page.getByText(/Sent to the interviewer: your typed answers, and this role's company/)).toBeVisible();
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await expect(page.getByText(/· Senior EM · For Wren Aerospace$/)).toBeVisible();
  await answerOneQuestion(page);
  const id = decodeURIComponent(new URL(page.url()).pathname.split('/').pop() ?? '');
  const sessionFile = await readFile(join(libraryDir, 'sessions', id, 'session.md'), 'utf8');
  expect(sessionFile).toContain(`role: ${slug}`);
  expect(sessionFile).toContain(`round: "${ROUND}"`);

  await page.goto(`/roles/${slug}?tab=prep`);
  const recent = page.getByRole('region', { name: 'Recent sessions' });
  await expect(recent.getByRole('listitem')).toHaveCount(1);
  await expect(recent.getByRole('listitem')).toContainText(`Behavioral · ${ROUND}`);
  await page.getByRole('tab', { name: 'Timeline' }).click();
  await expect(page.getByRole('tabpanel')).toContainText(`Practiced ${ROUND} (Behavioral mock)`);

  await page.goto('/history');
  await page.getByRole('combobox', { name: 'Role' }).selectOption({ label: 'Wren Aerospace' });
  await expect(page).toHaveURL(new RegExp(`role=${slug}`));
  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('for Wren Aerospace · Behavioral · Senior EM');
});
