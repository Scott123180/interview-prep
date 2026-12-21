import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';

const { libraryDir } = e2eEnvironment('e2e');
const FIXTURES = join(import.meta.dirname, 'fixtures', 'import');
const FILES = ['questions.csv', 'questions.yaml', 'questions.json', 'question.md', 'mixed.csv', 'notes.txt'].map((f) => join(FIXTURES, f));

const row = (page: Page, place: string) => page.getByRole('table', { name: 'Questions found' }).getByRole('row', { name: new RegExp(place.replace(/\./g, '\\.')) });

// Journey: choose files of every format → review guesses, duplicates and errors → import → the batch's collection (US1–US4).
test('import files, review them, and open the batch collection', async ({ page }) => {
  await page.goto('/question-bank');
  await page.getByRole('link', { name: 'Import', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Import questions' })).toBeVisible();

  await page.getByLabel('Choose files').setInputFiles(FILES);
  await page.getByRole('button', { name: 'Read files' }).click();
  await expect(page.getByRole('heading', { level: 2, name: '2 · Review' })).toBeFocused();
  await expect(page.getByText(/^Found 11 questions in 5 files\./)).toBeVisible();

  await expect(row(page, 'questions.csv, row 2')).toContainText('New · category from file');
  await expect(row(page, 'questions.csv, row 3').getByRole('combobox')).toHaveValue('behavioral/conflict');
  await expect(row(page, 'mixed.csv, row 2')).toContainText('Duplicate of “Why are you leaving your current role?”');
  await expect(row(page, 'mixed.csv, row 2').getByRole('checkbox')).not.toBeChecked();
  await expect(row(page, 'mixed.csv, row 5')).toContainText('Same as mixed.csv row 3');
  await expect(row(page, 'mixed.csv, row 4')).toContainText('mixed.csv, row 4: text — Missing question text.');
  await expect(row(page, 'mixed.csv, row 6')).toContainText('mixed.csv, row 6: levels —');
  await expect(row(page, 'notes.txt')).toContainText('Not a .md, .yaml, .yml, .json or .csv file.');
  await expect(row(page, 'questions.json, item 2')).toContainText('Needs a category');
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);

  await page.getByLabel('Category for First ninety days').selectOption('open-ended/questions-for-them');
  await row(page, 'questions.csv, row 3').getByRole('combobox').selectOption('behavioral/collaboration');
  await page.getByRole('button', { name: 'Import 9 questions' }).click();

  await expect(page.getByRole('heading', { level: 2, name: 'Imported 9 questions.' })).toBeVisible();
  await expect(page.getByText('Skipped 2 duplicates, 2 rows with errors and 1 file of another type.')).toBeVisible();
  const [mediate] = readdirSync(join(libraryDir, 'questions/behavioral/collaboration'));
  const file = readFileSync(join(libraryDir, 'questions/behavioral/collaboration', mediate!), 'utf8');
  expect(file).toContain('mediate a dispute');
  expect(file).toContain('source: imported');

  await page.getByRole('link', { name: 'View in question bank' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /^Collections › Imported: questions\.csv and 5 more \(\d{4}-\d{2}-\d{2}\)$/ })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Questions' }).getByRole('row')).toHaveCount(10);
});

// Journey: pick a folder → every supported file is read with its folder path, other files skipped; Back keeps the files (US5).
test('read a whole folder and go back to the chosen files', async ({ page }) => {
  await page.goto('/question-bank/import');

  await page.getByLabel('Choose a folder').setInputFiles(FIXTURES);
  await expect(page.getByRole('list', { name: 'Chosen files' })).toContainText('import/questions.yaml');
  await page.getByRole('button', { name: 'Read files' }).click();

  await expect(page.getByText(/^Found 11 questions in 5 files\./)).toBeVisible();
  await expect(row(page, 'import/notes.txt')).toContainText('Skipped');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('list', { name: 'Chosen files' }).getByRole('listitem')).toHaveCount(6);
});
