import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';

// Inbox journeys (010) with the fake extraction answers in e2e/fixtures/ai-script.yaml. The
// fixture inbox (e2e/fixtures/library/inbox/) fills the rest of the screen.

const { libraryDir } = e2eEnvironment('e2e');
const LARKSPUR = 'larkspur-systems-engineering-manager';
const EMAIL = `Subject: Next steps with Larkspur Systems

Hi Sam,

I'm Dana Ruiz, Recruiter at Larkspur Systems, about the Engineering Manager role at Larkspur Systems.
We would like to move you to the screening stage and set up a phone screen on January 6.

Best,
Dana`;
const JD = `Osprey Mobility is hiring a Senior Engineering Manager, Fleet Software (M3)

You will lead three teams building the software that dispatches our delivery fleet.`;

async function expectNoSeriousA11yIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
}

async function addAndExtract(page: Page, text: string, title: string) {
  await page.goto('/inbox');
  await page.getByRole('textbox', { name: 'Paste text' }).fill(text);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Added the pasted text. Press Extract suggestions to read it.');
  const card = page.getByRole('region', { name: 'Needs your OK' }).getByRole('article', { name: title });
  await card.getByRole('button', { name: 'Extract suggestions' }).click();
  await expect(card.getByRole('list', { name: 'Suggestions' })).toBeVisible();
  return card;
}

const suggestionRow = (card: ReturnType<Page['getByRole']>, sentence: string) => card.getByRole('listitem').filter({ hasText: sentence });

test('paste an email, extract, apply a stage change and a contact, see them on the timeline, then undo', async ({ page }) => {
  await page.goto('/inbox');
  await expect(page.getByRole('article', { name: 'Re: Northwind onsite on January 14' })).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  const card = await addAndExtract(page, EMAIL, 'Subject: Next steps with Larkspur Systems');
  await expect(card).toContainText('1 suggestion was left out because its quote is not in the text.');
  await expect(card.getByRole('combobox', { name: 'About' })).toHaveValue(LARKSPUR);
  await expect(suggestionRow(card, 'Move to Screening')).toContainText('move you to the screening stage');
  await expectNoSeriousA11yIssues(page);

  await suggestionRow(card, 'Move to Screening').getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status')).toHaveText('Applied: Move to Screening.');
  await suggestionRow(card, 'Add contact: Dana Ruiz').getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status')).toHaveText('Applied: Add contact: Dana Ruiz (Recruiter) · dana@larkspur.example.');

  await page.goto(`/roles/${LARKSPUR}?tab=timeline`);
  const timeline = page.getByRole('tabpanel');
  await expect(timeline).toContainText('Moved from Applied to Screening · from the inbox: Subject: Next steps with Larkspur Systems');
  await expect(timeline).toContainText('Contact added: Dana Ruiz (Recruiter) · from the inbox');

  await page.goto('/inbox');
  await page.getByRole('region', { name: 'Recent changes' }).getByRole('button', { name: 'Undo Moved Larkspur Systems to Screening' }).click();
  await expect(page.getByRole('status')).toHaveText('Undid: Moved Larkspur Systems to Screening.');
  expect(await readFile(join(libraryDir, 'roles', LARKSPUR, 'role.yaml'), 'utf8')).toMatch(/^stage: applied$/m);
  await page.goto(`/roles/${LARKSPUR}?tab=timeline`);
  await expect(page.getByRole('tabpanel')).toContainText('Undid: Moved Larkspur Systems to Screening');
});

test('paste a job description and create the role it proposes', async ({ page }) => {
  const card = await addAndExtract(page, JD, 'Osprey Mobility is hiring a Senior Engineering Manager, Fleet Software (M3)');
  await expect(card).toContainText('New role: Osprey Mobility · Senior Engineering Manager, Fleet Software · M3 (EM)');
  await card.getByRole('button', { name: 'Create role' }).click();
  await expect(page.getByRole('status')).toHaveText('Created role: Osprey Mobility · Senior Engineering Manager, Fleet Software · M3 (EM).');
  await expect(page.getByRole('region', { name: 'Done' })).toContainText('Osprey Mobility is hiring');

  await page.goto('/roles');
  await page.getByRole('link', { name: 'Osprey Mobility' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Osprey Mobility' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Job description' })).toContainText('dispatches our delivery fleet');
});

test('paste text in Import and review the questions found', async ({ page }) => {
  await page.goto('/question-bank/import');
  await page.getByRole('textbox', { name: 'Paste text' }).fill('Loop notes. How do you decide when to split a team? Later: Tell me about an incident you led end to end.');
  await page.getByRole('button', { name: 'Find questions' }).click();
  await expect(page.getByRole('heading', { level: 2, name: '2 · Review' })).toBeFocused();
  await expect(page.getByText(/^Found 2 questions in pasted text\./)).toBeVisible();
  const table = page.getByRole('table', { name: 'Questions found' });
  for (const picker of await table.getByRole('combobox').all()) {
    if ((await picker.inputValue()) === '') await picker.selectOption('open-ended/questions-for-them');
  }
  await page.getByRole('button', { name: 'Import 2 questions' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Imported 2 questions.' })).toBeVisible();
  await expect(page.getByText(/Added to the collection “Imported: pasted text/)).toBeVisible();
});
