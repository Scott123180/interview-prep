import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';
import { answerByTyping } from './support/live.ts';

// One journey (018): Research a role → a cited brief → add the company values to grading, add the
// research persona, review and import the reported questions → they sit in "Reported: Tern
// Robotics" marked Unverified → a practice session for the role is graded with the values. The
// research answer and the values grade come from e2e/fixtures/ai-script.yaml (fake provider, no
// web). The spec adds its own role, so parallel specs that read the fixture roles are not affected.

const { libraryDir } = e2eEnvironment('e2e');
const ROUND = 'Onsite: behavioral';

async function expectNoSeriousA11yIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
}

async function addRole(page: Page): Promise<string> {
  const created = await page.request.post('/api/roles', {
    data: { company: 'Tern Robotics', title: 'Senior Engineering Manager', track: 'em', stage: 'interviewing', levelName: 'M2', jobDescription: 'Lead two teams building picking robots.', rounds: [{ name: ROUND, date: '2099-04-02' }] },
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
  await answer.fill('The situation was a disagreement about a launch date. I decided to bring data.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(log).toContainText('What would you do differently next time?');
  await answer.fill('I would involve the team earlier, and we would ship sooner.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByText('Interview complete.')).toBeVisible();
}

test('research a company, accept its values, persona and reported questions, and grade a role session with the values', async ({ page }) => {
  const slug = await addRole(page);
  await page.goto(`/roles/${slug}?tab=research`);
  await expect(page.getByText('Sent to the research provider: company, role title, level and the job description text. Nothing personal.')).toBeVisible();
  await page.getByRole('button', { name: 'Research this company' }).click();

  const summary = page.getByRole('region', { name: 'Research summary' });
  await expect(summary).toContainText('Researched today');
  await expect(summary).toContainText('2 findings without a source were left out.');
  const culture = page.getByRole('region', { name: 'Engineering culture and stack' });
  await expect(culture).toContainText('Teams run blameless reviews after every fleet incident.');
  await expect(culture.getByRole('link', { name: 'Source 2: Careers at Tern' })).toHaveAttribute('href', 'https://tern.example/careers');
  await expect(culture.getByRole('link', { name: 'Source 2: Careers at Tern' })).toHaveAttribute('target', '_blank');
  const briefs = join(libraryDir, 'roles', slug, 'research');
  await expectNoSeriousA11yIssues(page);

  const values = page.getByRole('region', { name: 'Company values' });
  await values.getByRole('button', { name: 'Add to grading' }).click();
  await expect(values).toContainText('Added to behavioral grading for this role ✓');
  expect(await readFile(join(libraryDir, 'roles', slug, 'role.yaml'), 'utf8')).toContain('values:\n  - name: Customers first');

  const persona = page.getByRole('region', { name: 'Interviewer persona' });
  await persona.getByRole('button', { name: 'Add persona' }).click();
  await expect(persona).toContainText('Added to practice for this role ✓');
  const personaFile = await readFile(join(libraryDir, 'personas', `${slug}-pragmatic-hiring-manager.md`), 'utf8');
  expect(personaFile).toContain('source: research');
  expect(personaFile).toContain(`role: ${slug}`);

  await page.getByRole('region', { name: 'Reported questions' }).getByRole('link', { name: 'Review questions' }).click();
  await expect(page.getByText(/Found 2 questions in “Tern Robotics research”/)).toBeVisible();
  await page.getByRole('button', { name: /^Import 2 questions$/ }).click();
  await expect(page.getByText('Added to the collection “Reported: Tern Robotics”.', { exact: false })).toBeVisible();
  await page.getByRole('link', { name: 'View in question bank' }).click();
  const table = page.getByRole('table', { name: 'Questions' });
  await expect(table.getByRole('row').filter({ hasText: 'Unverified' })).toHaveCount(2);
  await table.getByRole('link', { name: /a customer changed your team's roadmap at Tern/ }).click();
  await expect(page.getByText(/Reported by candidates, not verified\./)).toBeVisible();
  await expect(page.getByRole('link', { name: 'https://reports.example/tern' })).toHaveAttribute('target', '_blank');

  await page.goto(`/roles/${slug}?tab=research`);
  await expect(page.getByRole('region', { name: 'Reported questions' }).getByRole('link', { name: 'Added to Reported: Tern Robotics' })).toBeVisible();
  expect((await readFile(join(briefs, readdirSync(briefs)[0]!), 'utf8'))).toMatch(/questions:\n {4}state: accepted/);
  await page.getByRole('tab', { name: 'Timeline' }).click();
  await expect(page.getByRole('tabpanel')).toContainText('Researched the company (4 sources)');
  await expect(page.getByRole('tabpanel')).toContainText('Research: added company values to grading — Customers first, Write it down');

  await page.goto(`/practice?role=${slug}`);
  await expect(page.getByRole('radio', { name: 'Pragmatic hiring manager (from research)' })).toBeChecked();
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await answerOneQuestion(page);
  await page.getByRole('link', { name: 'See your feedback' }).click();
  await expect(page.getByText("Graded with Tern Robotics's values: Customers first · Write it down")).toBeVisible();
  await expect(page.getByRole('img', { name: /^Company values: 3 out of 5$/ })).toBeVisible();
});
